#!/usr/bin/env bash
# ONE-OFF, DESTRUCTIVE: delete the Windows partitions on the system disk (MSR,
# NTFS system, NTFS recovery) and turn the freed space into a single ext4
# partition labelled "hs-data". provision.sh then mounts it at DATA_DIR.
#
#   sudo ./scripts/reclaim-windows-partition.sh /dev/nvme0n1 3 4
#
# Refuses to touch anything that isn't an unmounted Microsoft partition.
set -euo pipefail

[[ $EUID -eq 0 ]] || { echo "run with sudo" >&2; exit 1; }
[[ $# -ge 2 ]] || { echo "usage: $0 <disk> <partnum>..." >&2; exit 1; }

DISK="$1"; shift
PARTS=("$@")

MS_TYPES=(
  e3c9e316-0b5c-4db8-817d-f92df00215ae # Microsoft reserved
  ebd0a0a2-b9e5-4433-87c0-68b6b72699c7 # Microsoft basic data
  de94bba4-06d1-4d40-a16a-bfd50179d6ac # Windows recovery
)

part_dev() { [[ "$DISK" == *[0-9] ]] && echo "${DISK}p$1" || echo "${DISK}$1"; }

for n in "${PARTS[@]}"; do
  dev="$(part_dev "$n")"
  type="$(lsblk -no PARTTYPE "$dev")"
  if [[ ! " ${MS_TYPES[*]} " == *" $type "* ]]; then
    echo "refusing: $dev has type $type, not a Microsoft partition" >&2; exit 1
  fi
  if findmnt -rn -S "$dev" >/dev/null; then
    echo "refusing: $dev is mounted" >&2; exit 1
  fi
done

echo "About to delete on $DISK:"
for n in "${PARTS[@]}"; do lsblk -no NAME,SIZE,FSTYPE,PARTTYPENAME "$(part_dev "$n")"; done

for n in "${PARTS[@]}"; do wipefs -a "$(part_dev "$n")"; done
sgdisk $(printf -- '--delete=%s ' "${PARTS[@]}") "$DISK"

# New partition takes the lowest freed number and fills the free block it starts in.
NEW="${PARTS[0]}"
sgdisk --new="$NEW:0:0" --typecode="$NEW:8300" --change-name="$NEW:hs-data" "$DISK"
partprobe "$DISK"
udevadm settle
mkfs.ext4 -F -L hs-data "$(part_dev "$NEW")"

# Windows' bootloader lives on the shared ESP: drop its files and firmware entry
# so nothing can boot (or be booted by) it again.
rm -rf /boot/efi/EFI/Microsoft
for id in $(efibootmgr | sed -n 's/^Boot\([0-9A-F]\{4\}\)\* Windows Boot Manager.*/\1/p'); do
  efibootmgr -q -b "$id" -B
done

lsblk "$DISK"
echo "Done. Re-run provision.sh to mount hs-data at DATA_DIR."
