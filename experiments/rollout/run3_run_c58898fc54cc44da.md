# run_c58898fc54cc44da

from `cw_watch` · depth 3 · width 3 · beam 4 · rollouts 2 · cap 150 · NVIDIA-Nemotron-3.5-Bolt-E4B-UD-Q4_K_XL.gguf

| nodes | tellings | ended | rejoins | skips | fused | back on told | restated | truncated | max depth | s |
|---|---|---|---|---|---|---|---|---|---|---|
| 84 | 51 | 3 | 37 | 26 | 177 | 0% | 0 | 0 | 10 | 46 |

## Pull (share of first-round tellings through the node)

- 0.67 Villagers arrive hillside
- 0.67 Villagers help boy
- 0.33 The boy stays silent
- 0.33 Wolf attacks flock
- 0.33 Boy learns lesson
- 0.33 The boy cries wolf
- 0.33 The wolf attacks the flock
- 0.17 Villagers run to the hillside
- 0.17 Boy laughs
- 0.17 Villagers return to the village
- 0.17 Boy loses trust
- 0.17 Boy runs to villagers
- 0.17 Villagers guard flock
- 0.17 Boy sees wolf
- 0.17 Boy screams alarm
- 0.17 Villagers trust_boy reduced
- 0.17 Villagers leave village
- 0.17 Villagers reach hillside
- 0.17 Villagers see no wolf
- 0.17 Villagers return village

## Rejoins

1. after "Boy runs to villagers"
   - Villagers rush to hillside ~ Villagers arrive hillside (0.5)
   - Villagers help boy ~ Villagers help boy (1)

2. after "Boy screams alarm"
   - Villagers arrive hillside ~ Villagers arrive hillside (1)
   - Villagers help boy ~ Villagers help boy (1)

3. after "The boy calls wolf"
   - Wolf attacks flock ~ Wolf attacks flock (1)
   - Villagers rush hillside ~ Villagers arrive hillside (0.5)
   - Villagers help boy ~ Villagers help boy (1)
   - Boy learns lesson ~ Boy learns lesson (1)

4. after "The boy stops crying wolf"
   - Wolf attacks flock ~ Wolf attacks flock (1)
   - Villagers rush hillside ~ Villagers arrive hillside (0.5)
   - Villagers help boy ~ Villagers help boy (1)
   - Boy learns lesson ~ Boy learns lesson (1)

5. after "The villagers ignore the call"
   - Wolf attacks flock ~ The wolf attacks the flock (1)
   - Boy screams loudly ~ Boy screams alarm (0.5)
   - Villagers arrive at hillside ~ Villagers arrive hillside (1)
   - Villagers help boy ~ Villagers help boy (1)

6. after "(after Villagers leave village) The wolf attacks the flock"
   - The wolf attacks the flock ~ The wolf attacks the flock (1)
   - The boy screams ~ Boy screams alarm (0.67)
   - Villagers rush hillside ~ Villagers arrive hillside (0.5)
   - Villagers help boy ~ Villagers help boy (1)

7. after "Boy cries truly"
   - Villagers arrive hillside ~ Villagers arrive hillside (1)
   - Villagers help boy ~ Villagers help boy (1)

8. after "(after Villagers leave village) A villager returns to the hillside"
   - Wolf attacks flock ~ The wolf attacks the flock (1)
   - Boy shouts wolf ~ Boy sees wolf (0.5)
   - Villagers rush hillside ~ Villagers arrive hillside (0.5)
   - Villagers help boy ~ Villagers help boy (1)
   - Boy learns lesson ~ Boy learns lesson (1)

9. after "The villagers ignore the boy"
   - Wolf attacks flock ~ The wolf attacks the flock (1)
   - Boy screams wolf ~ Boy sees wolf (0.5)
   - Villagers arrive hillside ~ Villagers arrive hillside (1)
   - Villagers help boy ~ Villagers help boy (1)
   - Boy learns lesson ~ Boy learns lesson (1)

10. after "Villagers see wolf"
   - Villagers help boy ~ Villagers help boy (1)
   - Boy learns lesson ~ Boy learns lesson (1)

11. after "Villagers fight wolf"
   - Wolf leaves flock ~ Wolf attacks flock (0.5)
   - Villagers secure flock ~ Villagers defend flock (0.5)

12. after "Wolf attacks flock"
   - Boy screams wolf ~ Boy sees wolf (0.5)
   - Villagers see wolf ~ Villagers see wolf (1)
   - Villagers fight wolf ~ Villagers fight wolf (1)
   - Wolf dies ~ Wolf dies (1)
   - Villagers trust boy none ~ Villagers trust boy (0.75)

13. after "Villagers fight wolf"
   - Wolf dies ~ Wolf dies (1)
   - Villagers trust boy none ~ Villagers trust boy (0.75)

14. after "The boy shouts"
   - The villagers run to the hillside ~ Villagers arrive hillside (0.5)
   - The wolf flees ~ The wolf flees (1)
   - The boy helps the sheep ~ Boy helps villager (0.5)
   - The villagers help the boy ~ Villagers trust boy (0.5)

15. after "The wolf flees"
   - The boy helps the sheep ~ Boy helps villager (0.5)
   - The villagers help the boy ~ Villagers trust boy (0.5)

16. after "Villagers fight wolf"
   - Wolf flees ~ The wolf flees (1)
   - Villagers trust boy reduced ~ Villagers trust boy (0.75)

17. after "Boy points"
   - Villagers see wolf ~ Villagers see wolf (1)
   - Villagers fight wolf ~ Villagers fight wolf (1)

18. after "The boy sees the wolf"
   - The boy shouts for help ~ The boy shouts (0.67)
   - The villagers come to the hillside ~ Villagers arrive hillside (0.5)
   - The villagers help the boy ~ Villagers help boy (1)
   - The villagers reduce trust_boy ~ Villagers trust boy (0.75)

19. after "The boy sees the wolf"
   - The boy calls for help ~ The boy calls wolf (0.5)
   - The villagers come to the hillside ~ Villagers arrive hillside (0.5)
   - The villagers help the boy ~ Villagers help boy (1)
   - The villagers trust the boy ~ Villagers trust boy (1)

20. after "Villagers run to the hillside"
   - Wolf attacks boy ~ Wolf attacks flock (0.5)
   - Boy fights wolf ~ Boy sees wolf (0.5)
   - Villagers help boy ~ Villagers help boy (1)
   - Wolf retreats ~ Wolf retreats (1)

21. after "Boy screams"
   - Villagers rush ~ Villagers rush to the hillside (0.67)
   - Villagers help ~ Villagers help boy (0.67)
   - Wolf retreats ~ Wolf retreats (1)
   - Boy learns ~ Boy learns a lesson (0.67)

22. after "The boy cries wolf again"
   - Wolf attacks flock ~ The wolf attacks the flock (1)
   - Villagers rush hillside ~ Villagers rush to the hillside (1)
   - Villagers help boy ~ Villagers help boy (1)
   - Boy learns lesson ~ Boy learns lesson (1)

23. after "The wolf retreats to the forest"
   - Villagers arrive hillside ~ Villagers arrive hillside (1)
   - Villagers help flock ~ Villagers help boy (0.5)
   - Boy helps villagers ~ Boy helps villager (1)
   - Villagers reduce trust_boy ~ Villagers trust boy (0.75)

24. after "(after The boy shouts) The wolf retreats to the forest"
   - Villagers arrive hillside ~ Villagers run to the hillside (0.5)
   - Boy sees wolf gone ~ Boy sees wolf (0.75)
   - Villagers help flock ~ Villagers help boy (0.5)
   - Villagers reduce trust_boy ~ Villagers trust boy (0.75)

25. after "Wolf loses an arm"
   - Villagers capture the wolf ~ Villagers fight wolf (0.5)
   - Boy learns a lesson ~ Boy learns lesson (1)
   - Villagers trust the boy ~ Villagers trust boy (1)

26. after "(after Villagers rush to the hillside) The boy points at the wolf"
   - Villagers reach hillside ~ Villagers arrive hillside (0.5)
   - Villagers fight wolf ~ Villagers fight wolf (1)
   - Wolf retreats ~ Wolf retreats (1)
   - Villagers help boy ~ Villagers help boy (1)
   - Boy learns lesson ~ Boy learns lesson (1)

27. after "Boy watches the flock"
   - Villagers approach the hillside ~ Villagers arrive hillside (0.5)
   - Villagers help the boy ~ Villagers help boy (1)
   - Boy learns a lesson ~ Boy learns lesson (1)

28. after "The boy stops shouting"
   - Villagers arrive ~ Villagers arrive hillside (0.67)
   - Villagers see wolf ~ Villagers fight wolf (0.5)
   - Villagers fight wolf ~ Villager fights wolf (1)
   - Wolf dies ~ Wolf dies (1)
   - Villagers trust boy reduced ~ Villagers trust boy (0.75)

29. after "Villagers see wolf"
   - Villagers fight wolf ~ Villager fights wolf (1)
   - Wolf dies ~ Wolf dies (1)
   - Villagers trust boy reduced ~ Villagers trust boy (0.75)

30. after "Wolf loses a leg"
   - Boy sees the wolf ~ The boy calls wolf (0.5)
   - Villagers capture the wolf ~ Villagers fight wolf (0.5)
   - Boy learns his lesson ~ Boy learns lesson (1)
   - Villagers trust the boy ~ Villagers trust boy (1)

31. after "(after The boy shouts) The boy stops shouting"
   - Wolf attacks again ~ Wolf attacks flock (0.5)
   - Villagers rush to the hillside ~ Villagers arrive hillside (0.5)
   - Villagers catch the wolf ~ Villagers fight wolf (0.5)
   - Villagers punish the boy ~ Villagers trust boy (0.5)

32. after "The villagers run"
   - The wolf loses prey ~ Wolf loses an arm (0.5)
   - The villagers help the boy ~ Villagers trust boy (0.5)

33. after "(after The villagers ignore the boy) A villager checks the hillside"
   - A villager checks the hillside ~ A villager returns to the hillside (0.5)
   - The wolf attacks the flock ~ Wolf attacks flock (1)
   - The boy shouts wolf ~ Boy sees wolf (0.5)
   - The villagers rush to the hillside ~ Villagers rush to the hillside (1)

34. after "The boy laughs at the villagers"
   - Wolf attacks flock ~ Wolf attacks flock (1)
   - Villagers rush hillside ~ Villagers arrive hillside (0.5)
   - Villagers help boy ~ Villagers help boy (1)

35. after "The villagers fight the wolf"
   - The wolf retreats ~ Wolf retreats (1)
   - The villagers trust the boy ~ Villagers trust boy reduced (0.75)

36. after "The boy screams"
   - The villagers fight the wolf ~ Villagers fight wolf (1)
   - The wolf retreats ~ Wolf retreats (1)
   - The villagers scold the boy ~ Villagers help boy (0.5)
   - The boy learns a lesson ~ Boy learns lesson (1)

## Tellings

### 1. from The boy is set to watch the flock: The boy stays silent
- NEW  The boy stays silent
- NEW  Wolf attacks flock
- NEW  Villagers arrive hillside
- NEW  Villagers help boy
- NEW  Boy learns lesson

### 2. from The boy is set to watch the flock: The boy stays silent
- FUSE Wolf attacks flock ~ Wolf attacks flock (1)
- FUSE Villagers arrive hillside ~ Villagers arrive hillside (1)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Boy learns lesson ~ Boy learns lesson (1)

### 3. from The boy is set to watch the flock: The boy cries wolf
- NEW  The boy cries wolf
- NEW  Villagers run to the hillside
- NEW  Boy laughs
- NEW  Villagers return to the village
- NEW  Boy loses trust

### 4. from The boy is set to watch the flock: The wolf attacks the flock
- NEW  The wolf attacks the flock
- NEW  Boy runs to villagers
- JOIN Villagers rush to hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- NEW  Villagers guard flock

### 5. from The boy is set to watch the flock: The wolf attacks the flock
- NEW  Boy sees wolf
- NEW  Boy screams alarm
- JOIN Villagers arrive hillside ~ Villagers arrive hillside (1)
- FUSE Villagers help boy ~ Villagers help boy (1)
- NEW  Villagers trust_boy reduced

### 6. from The boy is set to watch the flock: The boy cries wolf
- NEW  Villagers leave village
- NEW  Villagers reach hillside
- NEW  Villagers see no wolf
- NEW  Villagers return village
- NEW  Boy feels shame
- NEW  Villagers reduce trust_boy
- NEW  Wolf attacks flock
- NEW  Villagers defend flock
- NEW  Flock loses sheep

### 7. from The boy stays silent: The boy calls wolf
- NEW  The boy calls wolf
- JOIN Wolf attacks flock ~ Wolf attacks flock (1)
- FUSE Villagers rush hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Boy learns lesson ~ Boy learns lesson (1)

### 8. from Villagers leave village: The boy stops crying wolf
- NEW  The boy stops crying wolf
- JOIN Wolf attacks flock ~ Wolf attacks flock (1)
- FUSE Villagers rush hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Boy learns lesson ~ Boy learns lesson (1)

### 9. from The boy stays silent: The villagers ignore the call
- NEW  The villagers ignore the call
- JOIN Wolf attacks flock ~ The wolf attacks the flock (1)
- FUSE Boy screams loudly ~ Boy screams alarm (0.5)
- FUSE Villagers arrive at hillside ~ Villagers arrive hillside (1)
- FUSE Villagers help boy ~ Villagers help boy (1)

### 10. from Villagers leave village: The wolf attacks the flock
- JOIN The wolf attacks the flock ~ The wolf attacks the flock (1)
- FUSE The boy screams ~ Boy screams alarm (0.67)
- FUSE Villagers rush hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- NEW  The wolf flees

### 11. from Villagers leave village: The boy stops crying wolf
- FUSE Wolf attacks flock ~ Wolf attacks flock (1)
- FUSE Villagers return to hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- NEW  Boy loses flock

### 12. from The boy stays silent: The villagers ignore the call
- FUSE Wolf attacks flock ~ The wolf attacks the flock (1)
- FUSE Boy sees attack ~ Boy sees wolf (0.5)
- NEW  Boy cries truly
- JOIN Villagers arrive hillside ~ Villagers arrive hillside (1)
- FUSE Villagers help boy ~ Villagers help boy (1)

### 13. from Villagers leave village: A villager returns to the hillside
- NEW  A villager returns to the hillside
- NEW  Wolf attacks flock
- NEW  Villager fights wolf
- NEW  Boy helps villager
- NEW  Wolf dies
- NEW  Villagers trust boy

### 14. from Villagers leave village: A villager returns to the hillside
- JOIN Wolf attacks flock ~ The wolf attacks the flock (1)
- FUSE Boy shouts wolf ~ Boy sees wolf (0.5)
- FUSE Villagers rush hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Boy learns lesson ~ Boy learns lesson (1)

### 15. from The boy stays silent: The boy calls wolf
- FUSE The wolf attacks the flock ~ Wolf attacks flock (1)
- FUSE The villagers rush the hillside ~ Villagers arrive hillside (0.5)
- FUSE The villagers help the boy ~ Villagers help boy (1)
- FUSE The boy learns a lesson ~ Boy learns lesson (1)

### 16. from The boy cries wolf: The villagers ignore the boy
- NEW  The villagers ignore the boy
- JOIN Wolf attacks flock ~ The wolf attacks the flock (1)
- FUSE Boy screams wolf ~ Boy sees wolf (0.5)
- FUSE Villagers arrive hillside ~ Villagers arrive hillside (1)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Boy learns lesson ~ Boy learns lesson (1)

### 17. from The boy cries wolf: The villagers ignore the boy
- FUSE Wolf attacks flock ~ The wolf attacks the flock (1)
- FUSE Boy screams wolf ~ Boy sees wolf (0.5)
- NEW  Villagers see wolf
- JOIN Villagers help boy ~ Villagers help boy (1)
- FUSE Boy learns lesson ~ Boy learns lesson (1)

### 18. from The boy cries wolf: The wolf attacks the flock
- FUSE The wolf attacks the flock ~ Wolf attacks flock (1)
- FUSE Villagers rush hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- NEW  Villagers fight wolf
- JOIN Wolf leaves flock ~ Wolf attacks flock (0.5)
- FUSE Villagers secure flock ~ Villagers defend flock (0.5)

### 19. from The boy cries wolf: The wolf attacks the flock
- FUSE Villagers run to the hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help the boy ~ Villagers help boy (1)
- FUSE Villagers defend the flock ~ Villagers guard flock (0.5)
- NEW  Wolf retreats
- NEW  Boy learns a lesson

### 20. from The boy cries wolf: The villagers come to the hillside
- FUSE The villagers come to the hillside ~ A villager returns to the hillside (0.5)
- FUSE Wolf attacks flock ~ Wolf attacks flock (1)
- JOIN Boy screams wolf ~ Boy sees wolf (0.5)
- FUSE Villagers see wolf ~ Villagers see wolf (1)
- FUSE Villagers fight wolf ~ Villagers fight wolf (1)
- JOIN Wolf dies ~ Wolf dies (1)
- FUSE Villagers trust boy none ~ Villagers trust boy (0.75)

### 21. from Villagers leave village: The wolf attacks the flock
- NEW  The boy shouts
- JOIN The villagers run to the hillside ~ Villagers arrive hillside (0.5)
- FUSE The wolf flees ~ The wolf flees (1)
- JOIN The boy helps the sheep ~ Boy helps villager (0.5)
- FUSE The villagers help the boy ~ Villagers trust boy (0.5)

### 22. from The boy cries wolf: The villagers come to the hillside
- FUSE Wolf attacks flock ~ The wolf attacks the flock (1)
- FUSE Boy screams wolf ~ Boy sees wolf (0.5)
- FUSE Villagers see wolf ~ Villagers see wolf (1)
- FUSE Villagers fight wolf ~ Villagers fight wolf (1)
- JOIN Wolf flees ~ The wolf flees (1)
- FUSE Villagers trust boy reduced ~ Villagers trust boy (0.75)

### 23. from The wolf attacks the flock: Villagers rush to the hillside
- NEW  Villagers rush to the hillside
- NEW  Boy points
- JOIN Villagers see wolf ~ Villagers see wolf (1)
- FUSE Villagers fight wolf ~ Villagers fight wolf (1)
- NEW  Wolf retreats
- NEW  Villagers help boy
- NEW  Boy learns lesson

### 24. from The wolf attacks the flock: Villagers rush to the hillside
- FUSE Villagers see wolf ~ Villagers see wolf (1)
- FUSE Villagers help flock ~ Villagers help boy (0.5)
- FUSE Villagers chase wolf ~ Villagers fight wolf (0.5)
- NEW  Wolf escapes
- NEW  Boy learns lesson
- NEW  Villagers trust boy

### 25. from The wolf attacks the flock: The wolf retreats to the woods
- NEW  The wolf retreats to the woods
- NEW  The boy sees the wolf
- JOIN The boy shouts for help ~ The boy shouts (0.67)
- FUSE The villagers come to the hillside ~ Villagers arrive hillside (0.5)
- FUSE The villagers help the boy ~ Villagers help boy (1)
- FUSE The villagers reduce trust_boy ~ Villagers trust boy (0.75)

### 26. from The wolf attacks the flock: The wolf retreats to the woods
- NEW  The boy sees the wolf
- JOIN The boy calls for help ~ The boy calls wolf (0.5)
- FUSE The villagers come to the hillside ~ Villagers arrive hillside (0.5)
- FUSE The villagers help the boy ~ Villagers help boy (1)
- FUSE The villagers trust the boy ~ Villagers trust boy (1)

### 27. from Villagers rush to the hillside: The boy points at the wolf
- FUSE The boy points at the wolf ~ Boy points (0.67)
- FUSE Villagers attack wolf ~ Villagers see wolf (0.5)
- FUSE Wolf retreats ~ Wolf retreats (1)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Boy learns lesson ~ Boy learns lesson (1)

### 28. from The boy shouts: Villagers run to the hillside
- NEW  Villagers run to the hillside
- JOIN Wolf attacks boy ~ Wolf attacks flock (0.5)
- FUSE Boy fights wolf ~ Boy sees wolf (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Wolf retreats ~ Wolf retreats (1)
- NEW  Boy loses trust

### 29. from The villagers ignore the boy: The wolf attacks the flock
- FUSE The wolf attacks the flock ~ The wolf attacks the flock (1)
- FUSE Boy screams ~ Boy screams alarm (0.67)
- JOIN Villagers rush ~ Villagers rush to the hillside (0.67)
- FUSE Villagers help ~ Villagers help boy (0.67)
- FUSE Wolf retreats ~ Wolf retreats (1)
- FUSE Boy learns ~ Boy learns a lesson (0.67)

### 30. from The villagers ignore the boy: The boy cries wolf again
- NEW  The boy cries wolf again
- JOIN Wolf attacks flock ~ The wolf attacks the flock (1)
- FUSE Villagers rush hillside ~ Villagers rush to the hillside (1)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Boy learns lesson ~ Boy learns lesson (1)

### 31. from The boy shouts: The wolf retreats to the forest
- NEW  The wolf retreats to the forest
- JOIN Villagers arrive hillside ~ Villagers arrive hillside (1)
- FUSE Villagers help flock ~ Villagers help boy (0.5)
- FUSE Boy helps villagers ~ Boy helps villager (1)
- FUSE Villagers reduce trust_boy ~ Villagers trust boy (0.75)

### 32. from The boy shouts: Villagers run to the hillside
- FUSE Wolf attacks boy ~ Wolf attacks flock (0.5)
- FUSE Boy fights wolf ~ Boy sees wolf (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Wolf retreats ~ Wolf retreats (1)
- NEW  Villagers trust boy reduced

### 33. from The boy shouts: The wolf retreats to the forest
- JOIN Villagers arrive hillside ~ Villagers run to the hillside (0.5)
- FUSE Boy sees wolf gone ~ Boy sees wolf (0.75)
- FUSE Villagers help flock ~ Villagers help boy (0.5)
- FUSE Villagers reduce trust_boy ~ Villagers trust boy (0.75)

### 34. from Villagers rush to the hillside: The villagers engage the wolf
- NEW  The villagers engage the wolf
- NEW  Wolf loses an arm
- JOIN Villagers capture the wolf ~ Villagers fight wolf (0.5)
- FUSE Boy learns a lesson ~ Boy learns lesson (1)
- FUSE Villagers trust the boy ~ Villagers trust boy (1)

### 35. from Villagers rush to the hillside: The boy points at the wolf
- JOIN Villagers reach hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers fight wolf ~ Villagers fight wolf (1)
- FUSE Wolf retreats ~ Wolf retreats (1)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Boy learns lesson ~ Boy learns lesson (1)

### 36. from Villagers rush to the hillside: The wolf retreats into the woods
- NEW  The wolf retreats into the woods
- NEW  Boy watches the flock
- JOIN Villagers approach the hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help the boy ~ Villagers help boy (1)
- FUSE Boy learns a lesson ~ Boy learns lesson (1)

### 37. from The boy shouts: The boy stops shouting
- NEW  The boy stops shouting
- JOIN Villagers arrive ~ Villagers arrive hillside (0.67)
- FUSE Villagers see wolf ~ Villagers fight wolf (0.5)
- JOIN Villagers fight wolf ~ Villager fights wolf (1)
- FUSE Wolf dies ~ Wolf dies (1)
- FUSE Villagers trust boy reduced ~ Villagers trust boy (0.75)

### 38. from The villagers ignore the boy: The boy cries wolf again
- FUSE Wolf attacks flock ~ The wolf attacks the flock (1)
- FUSE Villagers rush hillside ~ Villagers rush to the hillside (1)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Boy saves flock ~ Boy loses flock (0.5)

### 39. from Villagers rush to the hillside: The villagers engage the wolf
- NEW  Wolf loses a leg
- JOIN Boy sees the wolf ~ The boy calls wolf (0.5)
- FUSE Villagers capture the wolf ~ Villagers fight wolf (0.5)
- FUSE Boy learns his lesson ~ Boy learns lesson (1)
- FUSE Villagers trust the boy ~ Villagers trust boy (1)

### 40. from The boy shouts: The boy stops shouting
- JOIN Wolf attacks again ~ Wolf attacks flock (0.5)
- FUSE Villagers rush to the hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers catch the wolf ~ Villagers fight wolf (0.5)
- FUSE Villagers punish the boy ~ Villagers trust boy (0.5)
- NEW  Boy loses his flock

### 41. from The villagers ignore the boy: The wolf attacks the flock
- NEW  The boy screams
- NEW  The villagers run
- JOIN The wolf loses prey ~ Wolf loses an arm (0.5)
- FUSE The villagers help the boy ~ Villagers trust boy (0.5)
- NEW  The boy learns a lesson

### 42. from Villagers rush to the hillside: The wolf retreats into the woods
- FUSE The boy retrieves the flock ~ Boy watches the flock (0.5)
- FUSE The villagers approach the hillside ~ Villagers arrive hillside (0.5)
- NEW  The boy apologizes
- NEW  The villagers forgive the boy
- NEW  The boy returns to the pasture

### 43. from The villagers ignore the boy: A villager checks the hillside
- JOIN A villager checks the hillside ~ A villager returns to the hillside (0.5)
- FUSE The wolf attacks the flock ~ Wolf attacks flock (1)
- FUSE The boy shouts wolf ~ Boy sees wolf (0.5)
- FUSE The villagers rush to the hillside ~ Villagers rush to the hillside (1)
- NEW  The wolf escapes
- NEW  The boy weeps

### 44. from The boy calls wolf: The boy laughs at the villagers
- NEW  The boy laughs at the villagers
- JOIN Wolf attacks flock ~ Wolf attacks flock (1)
- FUSE Villagers rush hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- NEW  Boy cries wolf
- NEW  Villagers heed alarm
- NEW  Wolf escapes

### 45. from The villagers ignore the boy: A villager checks the hillside
- FUSE The wolf attacks the flock ~ Wolf attacks flock (1)
- FUSE The boy screams wolf ~ Boy sees wolf (0.5)
- FUSE The villagers rush the hillside ~ Villagers rush to the hillside (1)
- FUSE The wolf retreats ~ Wolf retreats (1)
- FUSE The villagers help the boy ~ Villagers help boy (1)

### 46. from The boy calls wolf: The boy laughs at the villagers
- FUSE Wolf attacks flock ~ Wolf attacks flock (1)
- FUSE Villagers rush hillside ~ Villagers arrive hillside (0.5)
- FUSE Villagers help boy ~ Villagers help boy (1)
- FUSE Boy cries wolf ~ Boy cries wolf (1)
- FUSE Villagers heed alarm ~ Villagers heed alarm (1)
- FUSE Wolf escapes ~ Wolf escapes (1)

### 47. from The boy calls wolf: The villagers come to the hillside
- FUSE The villagers come to the hillside ~ Villagers arrive hillside (0.5)
- FUSE The wolf attacks the flock ~ Wolf attacks flock (1)
- NEW  The boy watches the wolf
- NEW  The villagers fight the wolf
- JOIN The wolf retreats ~ Wolf retreats (1)
- FUSE The villagers trust the boy ~ Villagers trust boy reduced (0.75)

### 48. from The boy calls wolf: The villagers come to the hillside
- NEW  The wolf attacks the flock
- NEW  The boy screams
- JOIN The villagers fight the wolf ~ Villagers fight wolf (1)
- FUSE The wolf retreats ~ Wolf retreats (1)
- FUSE The villagers scold the boy ~ Villagers help boy (0.5)
- FUSE The boy learns a lesson ~ Boy learns lesson (1)
