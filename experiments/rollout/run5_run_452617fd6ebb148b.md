# run_452617fd6ebb148b

from `cw_watch` · depth 3 · width 3 · beam 4 · rollouts 2 · cap 150 · NVIDIA-Nemotron-3.5-Bolt-E4B-UD-Q4_K_XL.gguf

| nodes | tellings | ended | rejoins | skips | fused | back on told | restated | vetoed | truncated | max depth | s |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 150 | 34 | 27 | 11 | 2 | 24 | 0% | 3 | 56 | 0 | 10 | 74 |

## Pull (share of first-round tellings through the node)

- 0.33 The wolf attacks the flock
- 0.33 A villager investigates the hillside
- 0.33 The boy calls for help
- 0.17 The villagers rush toward the hillside
- 0.17 The boy stops crying and calls for help
- 0.17 The wolf retreats into the woods
- 0.17 The villagers protect the remaining flock
- 0.17 The villagers rush to the hillside
- 0.17 The boy watches the wolf attack the flock
- 0.17 The villagers defend the remaining flock
- 0.17 The wolf retreats to the forest
- 0.17 The villager sees the boy laughing
- 0.17 The villager returns to the village
- 0.17 The wolf attacks the flock
- 0.17 The boy finally cries wolf
- 0.17 The villagers rush to the hillside
- 0.17 The villagers save the flock
- 0.17 The boy shouts loudly at the villagers
- 0.17 The villagers ignore the boy's cries
- 0.17 The wolf attacks the flock

## Rejoins

1. after "Villagers.trust_boy=reduced"
   - The wolf attacks the flock ~ The wolf attacks the flock (1)
   - Flock.alive=no ~ Flock.alive=no, wolf.location=flock (0.5)

2. after "(after The villager sees the boy laughing) The wolf attacks the flock"
   - The wolf attacks the flock ~ The wolf attacks the flock (1)
   - The boy screams for help ~ The boy screams for help (1)

3. after "Villagers.location=hillside, flock.alive=no"
   - The villagers fight the wolf ~ The villagers fight the wolf (1)
   - Wolf.alive=no ~ Wolf.alive=no (1)

4. after "(after The villagers abandon their tasks for the hillside) The boy stops crying"
   - The wolf attacks the flock ~ The wolf attacks the flock swiftly (0.75)
   - The villagers realize the deception ~ The villagers realize the deception (1)

5. after "(after A villager investigates the hillside) The boy stops crying"
   - The boy stops crying ~ The boy stops crying (1)
   - The wolf attacks the flock ~ The wolf attacks the flock swiftly (0.75)

6. after "The boy sees the wolf attack the flock"
   - The villagers rush to the hillside ~ The villagers rush to the hillside (1)
   - The villagers fight the wolf ~ The villagers fight the wolf (1)

7. after "The boy shouts a real alarm"
   - The villagers rush to the hillside ~ The villagers rush to the hillside (1)
   - The villagers fight the wolf ~ The villagers fight the wolf (1)

8. after "A villager ignores the call"
   - The wolf attacks the flock ~ The wolf attacks the flock (1)
   - The boy cries for help again ~ The boy cries for help again (1)

9. after "The villagers confront the wolf"
   - The boy learns a hard lesson ~ The boy learns a hard lesson (1)

10. after "The villagers help the boy"
   - The wolf retreats to the forest ~ The wolf retreats to the forest (1)

11. after "The villagers help the boy fight the wolf"
   - Wolf.alive=no ~ Wolf.alive=no (1)

## Tellings

### 1. from The boy is set to watch the flock: The wolf attacks the flock
- NEW  The wolf attacks the flock
- NEW  The villagers rush toward the hillside
- NEW  The boy stops crying and calls for help
- NEW  The wolf retreats into the woods
- NEW  The villagers protect the remaining flock

### 2. from The boy is set to watch the flock: The wolf attacks the flock
- NEW  The villagers rush to the hillside
- NEW  The boy watches the wolf attack the flock
- NEW  The villagers defend the remaining flock
- NEW  The wolf retreats to the forest

### 3. from The boy is set to watch the flock: A villager investigates the hillside
- NEW  A villager investigates the hillside
- NEW  The villager sees the boy laughing
- NEW  The villager returns to the village
- NEW  The wolf attacks the flock
- NEW  The boy finally cries wolf
- NEW  The villagers rush to the hillside
- NEW  The villagers save the flock

### 4. from The boy is set to watch the flock: The boy calls for help
- NEW  The boy calls for help
- NEW  The boy shouts loudly at the villagers
- NEW  The villagers ignore the boy's cries
- NEW  The wolf attacks the flock
- NEW  The villagers finally reach the hillside
- NEW  The villagers fight the wolf
- NEW  The boy learns a hard lesson

### 5. from The boy is set to watch the flock: A villager investigates the hillside
- NEW  The villager sees the boy laughing
- NEW  Boy.crying_wolf=yes, boy.location=hillside, villagers.trust_boy=reduced
- NEW  The villagers ignore the boy's next alarm
- NEW  Alarm.heeded=no, boy.crying_wolf=yes, villagers.trust_boy=reduced
- NEW  The wolf attacks the flock
- NEW  Flock.alive=no, wolf.location=flock
- NEW  The villagers finally help the boy
- NEW  Villagers.location=hillside, villagers.trust_boy=full

### 6. from The boy is set to watch the flock: The boy calls for help
- NEW  The villagers abandon their tasks for the hillside
- NEW  The boy laughs at the villagers' reaction
- NEW  The wolf attacks the flock swiftly
- NEW  The villagers realize the deception
- NEW  The wolf escapes into the woods
- NEW  The boy weeps over the lost flock

### 7. from The villager sees the boy laughing: The boy stops laughing
- NEW  The boy stops laughing
- NEW  The boy calls for help
- NEW  Boy.crying_wolf=yes
- NEW  Villagers.trust_boy=reduced
- JOIN The wolf attacks the flock ~ The wolf attacks the flock (1)
- FUSE Flock.alive=no ~ Flock.alive=no, wolf.location=flock (0.5)

### 8. from The villager sees the boy laughing: The boy stops laughing
- FUSE The boy calls out for help ~ The boy calls for help (0.75)
- FUSE Boy.crying_wolf=yes ~ Boy.crying_wolf=yes (1)
- FUSE Villagers.trust_boy=reduced ~ Villagers.trust_boy=reduced (1)
- FUSE The wolf attacks the flock ~ The wolf attacks the flock (1)
- FUSE Flock.alive=no ~ Flock.alive=no, wolf.location=flock (0.5)

### 9. from The villagers abandon their tasks for the hillside: The boy stops crying
- NEW  The boy stops crying
- NEW  The boy sees the wolf approach the flock
- NEW  The boy shouts a real alarm
- NEW  The villagers return to the hillside
- NEW  Alarm.heeded=yes

### 10. from The villager sees the boy laughing: The villagers return to the village
- NEW  The villagers return to the village
- NEW  The boy feels a sudden fear
- NEW  Boy.crying_wolf=yes
- NEW  The wolf attacks the flock
- NEW  Wolf.location=flock
- NEW  The villagers hear the true alarm
- NEW  Alarm.heeded=yes
- NEW  Villagers.trust_boy=reduced

### 11. from A villager investigates the hillside: The wolf attacks the flock
- NEW  The wolf attacks the flock
- NEW  The boy screams for help
- NEW  Boy.crying_wolf=yes
- NEW  The villagers rush to the hillside
- NEW  Villagers.location=hillside
- NEW  Villagers.trust_boy=reduced
- NEW  The villagers fight the wolf
- NEW  Wolf.alive=no

### 12. from The villager sees the boy laughing: The wolf attacks the flock
- JOIN The wolf attacks the flock ~ The wolf attacks the flock (1)
- FUSE The boy screams for help ~ The boy screams for help (1)
- NEW  Boy.crying_wolf=yes, villagers.trust_boy=reduced
- NEW  The villagers rush to the hillside
- NEW  Villagers.location=hillside, flock.alive=no
- JOIN The villagers fight the wolf ~ The villagers fight the wolf (1)
- FUSE Wolf.alive=no ~ Wolf.alive=no (1)

### 13. from The villager sees the boy laughing: The villagers return to the village
- NEW  The wolf attacks the flock
- NEW  The boy cries for help
- NEW  The villagers hear the cry
- NEW  The villagers help the flock

### 14. from The villagers abandon their tasks for the hillside: The boy stops crying
- JOIN The wolf attacks the flock ~ The wolf attacks the flock swiftly (0.75)
- FUSE The villagers realize the deception ~ The villagers realize the deception (1)
- NEW  The villagers chase the boy off the hillside
- NEW  The wolf eats some of the flock

### 15. from A villager investigates the hillside: The boy stops crying
- JOIN The boy stops crying ~ The boy stops crying (1)
- FUSE The wolf attacks the flock ~ The wolf attacks the flock swiftly (0.75)
- NEW  The villagers rush to the hillside
- NEW  The boy helps the villagers fight the wolf

### 16. from The villagers abandon their tasks for the hillside: The wolf attacks the flock
- NEW  The wolf attacks the flock
- NEW  The boy sees the wolf attack the flock
- NEW  The boy cries for help again
- NEW  The villagers ignore the boy's cries
- NEW  The wolf harms the flock

### 17. from A villager investigates the hillside: The wolf attacks the flock
- NEW  The boy sees the wolf attack the flock
- JOIN The villagers rush to the hillside ~ The villagers rush to the hillside (1)
- FUSE The villagers fight the wolf ~ The villagers fight the wolf (1)
- NEW  The boy helps the villagers clean the flock

### 18. from A villager investigates the hillside: The boy stops crying
- NEW  The boy sees the wolf near the flock
- NEW  The boy shouts a real alarm
- JOIN The villagers rush to the hillside ~ The villagers rush to the hillside (1)
- FUSE The villagers fight the wolf ~ The villagers fight the wolf (1)
- NEW  The villagers help the boy

### 19. from The villager sees the boy laughing: The wolf attacks the flock
- NEW  The villagers rush toward the hillside
- NEW  The boy cries out for help
- NEW  The villagers defend the flock from the wolf
- NEW  The wolf retreats into the woods
- NEW  The villagers help the boy gather the remaining flock

### 20. from The boy calls for help: A villager ignores the call
- NEW  A villager ignores the call
- JOIN The wolf attacks the flock ~ The wolf attacks the flock (1)
- FUSE The boy cries for help again ~ The boy cries for help again (1)
- NEW  The villagers finally come to the hillside
- NEW  The villagers confront the wolf
- JOIN The boy learns a hard lesson ~ The boy learns a hard lesson (1)

### 21. from The villagers abandon their tasks for the hillside: The wolf attacks the flock
- NEW  The villagers realize the danger
- NEW  The villagers defend the flock against the wolf
- NEW  The boy learns his deceit caused harm

### 22. from The boy calls for help: A villager ignores the call
- NEW  The wolf attacks the flock
- NEW  The boy cries out again
- NEW  The villagers finally come to the hillside
- NEW  The villagers help the boy defend the flock
- NEW  The wolf retreats into the forest
- NEW  The villagers restore the boy's trust

### 23. from The boy calls for help: The wolf attacks the flock
- NEW  The wolf attacks the flock
- NEW  The villagers rush to the hillside
- NEW  The boy cries for help again
- NEW  The villagers help the boy
- JOIN The wolf retreats to the forest ~ The wolf retreats to the forest (1)

### 24. from The boy calls for help: The wolf attacks the flock
- NEW  The villagers rush to the hillside
- NEW  Villagers.location=hillside, villagers.trust_boy=reduced
- NEW  The boy cries for real help
- NEW  Boy.crying_wolf=yes
- NEW  The villagers help the boy fight the wolf
- JOIN Wolf.alive=no ~ Wolf.alive=no (1)

### 25. from The boy calls for help: A villager rushes to the hillside
- NEW  A villager rushes to the hillside
- NEW  The villager sees no wolf
- NEW  The boy laughs at the villager
- NEW  The villagers ignore the boy
- NEW  The wolf attacks the flock
- NEW  The boy cries for help again
- NEW  The villagers finally help the boy

### 26. from The boy calls for help: A villager rushes to the hillside
- NEW  The villager sees the wolf attacking the flock
- NEW  The villagers join the villager at the hillside
- NEW  The villagers drive the wolf away from the flock
- NEW  The boy sees the wolf flee the flock
- NEW  The boy learns a hard lesson from the villagers

### 27. from The villagers realize the danger: The boy points at the wolf
- NEW  The boy points at the wolf
- NEW  The villagers grab tools
- NEW  The villagers fight the wolf
- NEW  The boy watches the scattered flock

### 28. from The villagers realize the danger: The wolf runs away
- NEW  The wolf runs away
- NEW  The boy retrieves the scattered flock
- NEW  The villagers return to their tasks
- NEW  The boy learns a lesson about honesty

### 29. from The villagers realize the danger: The villagers fight the wolf
- NEW  The villagers fight the wolf
- NEW  The wolf retreats into the woods
- NEW  The boy helps gather the remaining sheep
- NEW  The villagers restore the boy's trust

### 30. from The wolf attacks the flock: The wolf flees the flock
- NEW  The wolf flees the flock
- NEW  The boy gathers the remaining sheep
- NEW  Flock.guarded=yes
- NEW  The villagers approach the hillside
- NEW  Villagers.location=hillside
- NEW  The boy apologizes to the villagers
- NEW  Boy.crying_wolf=no

### 31. from The wolf attacks the flock: A villager rushes to the hillside
- NEW  A villager rushes to the hillside
- NEW  The villager confronts the wolf
- NEW  Wolf.location=villager, flock.alive=no
- NEW  The villagers help the boy
- NEW  Boy.crying_wolf=no, villagers.location=hillside
- NEW  The villagers capture the wolf
- NEW  Wolf.location=village
