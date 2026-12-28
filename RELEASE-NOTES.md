# Original Ember Frontier — Release 2.2

- Original playable Ember Frontier restored as the sole map. Original geometry, site position, resources, fog, controls and animations are supplied by the original campaign renderer. No newer map/field-orders switch, extra objective banner or separate overlay.
- Retain the actual current gameplay engine, bug fixes, nav menus, site action panels, gathering, support shields, EMP recovery, Citadel cycles, real march timers and first-clear cutscene support.
- Living Coast 2.1 and Wide 2.0.1 are preserved in Git history. Living Coast-only traffic and reclamation graphics remain stored but are no longer active on the original map; they are not represented as integrated features.
- Optional one-time fresh-start link archives existing campaign keys on the device; ordinary entry retains saves.

# Living Coast Original Layout — Release 2.1

- Restores Living Coast V3 terrain, coastline, ten authored Citadel positions, camera, roads, civilian traffic and walking routes (580 × 1600). The wider 2.0.1 release remains available in Git history.
- All 118 canonical field sites and 24 canonical hearts remain reachable; 14 legacy hearts and generic nodes are placed on the compact terrain. The original gameplay engine, support/EMP gates, resource and mail rewards, march timers and first-victory videos remain unchanged.
- Twelve real reclamation parcels and all seven designs retain their authoritative timers.
- Open the fresh-start link once to begin HQ1; local save is archived before removal. Standard entry does not reset other players.
- Verified three independent starter sequences, 1770 flight samples, 96 reclamation checks and 36 native reclamation meshes. Physical Safari remains unverified.

# Living Coast Wide — Release 2.0

- A single expanded coastal World view replaces the prior two-view map. Its playable terrain is approximately 7.17 times the previous Living Coast footprint, with ten original detailed Citadels distributed across eight road corridors, 14 additional canonical Heart locations, and 26 unoccupied future regions (50 total). All 118 existing canonical field-site IDs are preserved.
- Normal player site cards, HQ requirements, starter EMP recovery, support-node prerequisite gates, resource gathering, attacks, Mail, research, equipment, buffs and timers remain authoritative in the same campaign save. World objects and visible march effects follow engine state. The starter scout and EMP recovery use the existing truck design. The cockpit is not promoted.
- Ten approved first-shutdown films are attached to their matching detailed Citadel IDs, played once from the authoritative first-clear event, with a skip and safe failure path. Phone-optimized encodes preserve the original cut contents; full-resolution originals remain archived.
- Ambient traffic, civilians and rebuilding use the existing art. Twelve human parcels transition through seven approved styles over 18–84 hours after actual scouting/gathering discoveries. These visual projects do not grant unapproved resource rewards. The existing economy is unchanged.
- Player fog and discovery gates are restored. The compact campaign objective guides starter missions; map march timers focus the active march. Pilot Account offers reversible, confirmed fresh-campaign and prior-save restore controls rather than resetting existing saves on update.
- Public URL and canonical save keys are unchanged. Rollback source: hotfix 1.1 at 8ffc20698a044ad9b3fc0c498b154ecfa760746e. No private save is bundled.
- Validation includes native geometry, camera and traffic checks, exact victory-film mapping, reclamation stages, save swap, and isolated authoritative engine playthroughs. Actual iPhone Safari GPU performance is not verified by these checks.
- Release 2.0.1: browser smoke testing exposed an old card animation override that clipped the action modal off-screen. Unified-map modal centering now takes precedence, with scrollable height on smaller screens.
