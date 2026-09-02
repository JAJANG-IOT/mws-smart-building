# Junior High Building Control V2 - Release QA Checklist

Use this checklist before promoting `v2.0.0-rc.1` to `v2.0.0`.

## Visual / responsive

- [ ] HAOS desktop 1920x1080 looks correct
- [ ] HAOS laptop-size viewport looks correct
- [ ] HAOS mobile 390-414px class device looks correct
- [ ] Home Assistant Companion App portrait looks correct
- [ ] Home Assistant Companion App landscape looks correct
- [ ] Building Overview is not redesigned after freeze
- [ ] System Health is centered and readable
- [ ] weather pill is compact and aligned
- [ ] Room User `School Hours` is not truncated
- [ ] dialogs fit inside the HAOS panel width
- [ ] Settings does not overlap content

## NOC / Admin - Building Overview

- [ ] Building Status reflects HA state
- [ ] Active Rooms count is correct
- [ ] Active Alerts count is correct
- [ ] System Health reflects expected entities
- [ ] IT Room state is correct
- [ ] Makerspace state is correct
- [ ] Alert Center opens and closes
- [ ] Force Close confirmation opens
- [ ] Resume Normal Schedule is correct for current state
- [ ] Manage Schedule opens

## IT Room

- [ ] Occupancy state is correct
- [ ] Lighting state is correct
- [ ] AC Expected State is correct
- [ ] Overtime state is correct
- [ ] Lighting control works
- [ ] Manual Hold works
- [ ] Overtime control works
- [ ] automation status is correct
- [ ] recent state timestamps update
- [ ] vacancy timer is correct
- [ ] room idle timer is correct

## Makerspace

- [ ] Left Lighting state is correct
- [ ] Right Lighting state is correct
- [ ] Natural Light state is correct
- [ ] Overtime state is correct
- [ ] Left Lighting control works
- [ ] Right Lighting control works
- [ ] Observer Mode works
- [ ] Smart Lamp Automation works
- [ ] maximum lamp ON timer behaves correctly

## Schedule / safety

- [ ] Weekday Close saves correctly
- [ ] Saturday School saves correctly
- [ ] Saturday Close saves correctly
- [ ] Early Close Today behaves correctly
- [ ] Early Close Time is hidden/disabled appropriately when Early Close is off
- [ ] Holiday handling is correct
- [ ] Force Close closes managed rooms
- [ ] Force Close cancels active overtime where expected
- [ ] Resume Normal Schedule restores protected schedule behaviour

## Overtime workflow

- [ ] Room User can choose a valid end time
- [ ] Room User can choose a reason
- [ ] Submit creates Pending state
- [ ] NOC sees the pending request
- [ ] NOC Approve works
- [ ] NOC Reject works
- [ ] Room User sees Approved state
- [ ] Room User sees Rejected state
- [ ] User can submit a new request after rejection
- [ ] request cannot bypass Force Close
- [ ] request queue behaviour is correct

## Roles / security

- [ ] HA Admin/Owner routes to NOC/Admin
- [ ] assigned IT Room user sees only IT Room user dashboard
- [ ] assigned Makerspace user sees only Makerspace user dashboard
- [ ] unassigned user fails closed
- [ ] ambiguous room assignment fails closed
- [ ] backend scripts reject unauthorized physical actions
- [ ] room users cannot access NOC safety controls
- [ ] room users cannot access diagnostics/configuration controls

## Failure / edge cases

- [ ] weather entity unavailable does not crash UI
- [ ] occupancy unavailable is handled clearly
- [ ] room entity unavailable is handled clearly
- [ ] HA reconnect restores state
- [ ] browser refresh restores correct dashboard role
- [ ] service failure shows useful feedback
- [ ] rapid double taps do not create unsafe duplicate actions
- [ ] timers recover after refresh/reconnect

## Release decision

- [ ] No blocker remains
- [ ] known non-blocking issues are documented
- [ ] release documentation matches deployed cache key
- [ ] previous known-good bundle is backed up
- [ ] release branch/checkpoint exists
- [ ] CI build passes
- [ ] approved RC is ready to promote to `v2.0.0`
