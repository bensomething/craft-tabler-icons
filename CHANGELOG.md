# Changelog

## 1.13.7 - 2026-12-14

### Changed

- Updated to [Tabler Icons 3.58.0](https://github.com/tabler/tabler-icons/releases/tag/v3.58.0), adding 18 icons.

## 1.13.6 - 2026-12-11

### Changed

- Updated to [Tabler Icons 3.57.0](https://github.com/tabler/tabler-icons/releases/tag/v3.57.0), adding 18 icons.

## 1.13.5 - 2026-12-08

### Changed

- Updated to [Tabler Icons 3.56.0](https://github.com/tabler/tabler-icons/releases/tag/v3.56.0), adding 18 icons.

## 1.13.4 - 2026-12-01

### Changed

- Updated to [Tabler Icons 3.55.0](https://github.com/tabler/tabler-icons/releases/tag/v3.55.0), adding filled variants of 317 icons, moving 94 icons out of the System category into more specific ones (so they now turn up when searching for terms like `weather` or `buildings`), and redrawing 16 sport and people icons.

## 1.13.3 - 2026-12-01

### Changed

- Updated to [Tabler Icons 3.54.0](https://github.com/tabler/tabler-icons/releases/tag/v3.54.0), adding 16 icons, a filled variant of `parking`, and redrawing `unlink`.

## 1.13.2 - 2026-11-26

### Changed

- Updated to [Tabler Icons 3.53.0](https://github.com/tabler/tabler-icons/releases/tag/v3.53.0), adding 18 icons.

## 1.13.1 - 2026-11-14

### Added

- Added the `nativeIconSets` config setting. Set it to `'fields'` to offer the Tabler icon sets in native Icon fields only (not in the icon pickers for entry types and field options), or `false` to stop registering them altogether.

### Changed

- Updated to [Tabler Icons 3.52.0](https://github.com/tabler/tabler-icons/releases/tag/v3.52.0), adding 259 icons and redrawing 2 others.
- Tabler renamed `align-justified` to `align-left-justified`. Fields that already use `align-justified` keep working and switch to the new name the next time they're saved.

### Fixed

- Fixed outline icons rendering filled in Craft 6's native icon picker.

## 1.13.0 - 2026-11-11

### Added

- Added support for Craft CMS 6, via the Yii2 adapter (`craftcms/yii2-adapter`).

## 1.12.1 - 2026-11-09

### Changed

- Updated to [Tabler Icons 3.51.0](https://github.com/tabler/tabler-icons/releases/tag/v3.51.0), adding 30 icons and redrawing 2 others.

## 1.12.0 - 2026-11-04

### Added

- On Craft 5.12+, Tabler icons are available in Craft's native Icon field, as the **Tabler** and **Tabler (Filled)** icon sets.
- Tabler Icon fields and the `tabler()` Twig function accept native Icon field values from the Tabler icon sets (`tabler:heart`, `tabler-filled:heart`), so a native Icon field can be switched to a Tabler Icon field without losing its Tabler icons.

## 1.11.4 - 2026-10-28

### Changed

- Updated to [Tabler Icons 3.50.0](https://github.com/tabler/tabler-icons/releases/tag/v3.50.0), adding 19 icons and redrawing 21 others.

## 1.11.3 - 2026-10-05

### Changed

- Updated to [Tabler Icons 3.49.0](https://github.com/tabler/tabler-icons/releases/tag/v3.49.0), adding 18 icons and redrawing 3 others. Tabler also rewrote the search keywords for every icon, so picker search results will differ from previous versions.

## 1.11.2 - 2026-09-23

### Changed

- Updated to [Tabler Icons 3.48.0](https://github.com/tabler/tabler-icons/releases/tag/v3.48.0), adding 18 icons.

## 1.11.1 - 2026-09-19

### Changed

- Updated to [Tabler Icons 3.47.0](https://github.com/tabler/tabler-icons/releases/tag/v3.47.0), adding 18 icons.

## 1.11.0 - 2026-07-30

### Added

- The picker now shows the ten most recently selected icons above the search results, with a **Show Recently Used** field setting to turn them off. The list is stored in the browser and shared by every Tabler Icon field.

### Changed

- Read-only fields (revisions, restricted field layouts) now show just the icon, rather than disabled **Choose** and **Remove** buttons.

## 1.10.1 - 2026-07-29

### Changed

- Updated to [Tabler Icons 3.46.0](https://github.com/tabler/tabler-icons/releases/tag/v3.46.0), adding 18 icons and redrawing 15 others.

## 1.10.0 - 2026-07-15

### Added

- Added GraphQL support: Tabler Icon fields resolve to a `tabler_Icon` type with `name`, `variant`, `label`, `classes`, and `svg(size)` subfields.

### Changed

- Updated to [Tabler Icons 3.45.0](https://github.com/tabler/tabler-icons/releases/tag/v3.45.0), adding 20 icons. Tabler corrected the spelling of 10 icon names (e.g. `mood-confuzed` → `mood-confused`). Saved values using the old names still resolve, and update themselves the next time the element is saved.

## 1.9.1 - 2026-07-14

### Changed

- The picker header now adapts to small screens.

## 1.9.0 - 2026-07-14

### Added

- Tabler Icon fields are now inline-editable in element indexes.
- Added a **Show Categories Dropdown** field setting to hide the picker’s category filter.

## 1.8.2 - 2026-07-14

### Fixed

- Fixed Thumbnail Source icons rendering as solid squares on hovered rows in relation-field search results and other CP menus.

## 1.8.1 - 2026-07-14

### Fixed

- Card thumbnails from a Tabler Icon Thumbnail Source now render small (24px), matching the native Icon field, instead of filling the card’s image slot.

## 1.8.0 - 2026-07-14

### Added

- Added a `tabler` Twig filter that replaces `{icon:name}` tokens in plain and rich text with inline SVG — ideal for CKEditor fields.

## 1.7.0 - 2026-07-14

### Added

- Added a **Show Random Button** field setting: a shuffle button in the picker selects a random icon from the current results. Clicking focuses the icon (`Enter`/`Space` selects it), activating the button from the keyboard keeps focus on it so `Enter`/`Space` re-rolls, with `Tab` or `Down` moving to the selected icon.
- Pressing `Down` in the picker’s search field now jumps focus into the grid, to the currently-selected icon when there is one, or the first result.

### Changed

- The category dropdown is now filled-aware. When the filled style is active it only lists categories containing filled icons, and the dropdown now sits after the Outline/Filled tabs it depends on.
- The currently-selected icon in the picker now uses the hover styling, and stays highlighted when the picker is reopened.
- Opening the picker with an icon selected now scrolls to it (switching to its outline/filled tab if needed) and makes it the keyboard entry point.

## 1.6.0 - 2026-07-09

### Added

- The field can now be used as an entry type’s Thumbnail Source, showing the selected icon as the entry’s thumbnail in element indexes and cards.

## 1.5.0 - 2026-07-07

### Added

- Added keyboard navigation in the picker grid: arrow keys move between icons, Home/End jump to the first/last result, `Enter` or `Space` selects.

### Changed

- This release also consolidates the changelog. Versions 1.0.0–1.4.1 covered the initial build-out.
