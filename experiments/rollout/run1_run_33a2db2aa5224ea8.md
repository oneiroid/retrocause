# run_33a2db2aa5224ea8

from `red_meet` · depth 1 · width 4 · beam 8 · rollouts 2 · cap 150 · NVIDIA-Nemotron-3.5-Bolt-E4B-UD-Q4_K_XL.gguf

| nodes | tellings | ended | rejoins | skips | fused | back on told | restated | truncated | max depth | s |
|---|---|---|---|---|---|---|---|---|---|---|
| 25 | 7 | 1 | 5 | 1 | 17 | 21% | 0 | 0 | 7 | 9 |

## Pull (share of first-round tellings through the node)

- 0.57 Woodcutter finds the house
- 0.57 Woodcutter defeats the wolf
- 0.57 [told] The wolf reaches the house first
- 0.43 Red picks flowers
- 0.43 [told] The wolf swallows the grandmother
- 0.29 Red turns back toward the path
- 0.29 Red helps grandmother
- 0.29 Red ignores the warning
- 0.29 Wolf asks Red about her destination
- 0.14 Woodcutter finds the wolf in the woods
- 0.14 Red reaches the grandmother house
- 0.14 Wolf waits by the door
- 0.14 Woodcutter finds the wolf
- 0.14 Woodcutter saves Red
- 0.14 Red sees the wolf
- 0.14 Red leaves the woods
- 0.14 Wolf disguises self
- 0.14 Red enters cottage
- 0.14 Red answers the wolf
- 0.14 Wolf suggests picking flowers

## Rejoins

1. after "Red picks flowers"
   - Wolf reaches grandmother house ~ The wolf reaches the house first (0.6)
   - Wolf eats grandmother ~ The wolf swallows the grandmother (0.5)
   - Woodcutter finds wolf ~ Woodcutter finds the house (0.5)
   - Woodcutter kills wolf ~ Woodcutter defeats the wolf (0.5)
   - Red finds grandmother ~ Red helps grandmother (0.5)

2. after "Wolf eats grandmother"
   - Woodcutter finds wolf ~ Woodcutter finds the house (0.5)
   - Woodcutter kills wolf ~ Woodcutter defeats the wolf (0.5)
   - Red finds grandmother ~ Red helps grandmother (0.5)

3. after "Red enters cottage"
   - Woodcutter finds wolf ~ Woodcutter finds the house (0.5)
   - Woodcutter defeats wolf ~ Woodcutter defeats the wolf (1)

4. after "Wolf suggests picking flowers"
   - Red picks flowers ~ Red picks flowers (1)
   - Wolf reaches grandmother's house ~ The wolf reaches the house first (0.6)

5. after "Wolf directs Red off path"
   - Red gathers flowers ~ Red stops to gather flowers (0.75)
   - Wolf reaches grandmother house ~ The wolf reaches the house first (0.6)
   - Wolf eats grandmother ~ The wolf swallows the grandmother (0.5)
   - Woodcutter finds wolf ~ Woodcutter finds the house (0.5)
   - Woodcutter defeats wolf ~ Woodcutter defeats the wolf (1)

## Tellings

### 1. from The wolf stops her on the path: Red turns back toward the path
- NEW  Red turns back toward the path
- NEW  Red reaches the grandmother house
- NEW  Wolf waits by the door
- NEW  Woodcutter finds the wolf
- NEW  Woodcutter saves Red

### 2. from The wolf stops her on the path: Red turns back toward the path
- NEW  Red sees the wolf
- NEW  Red leaves the woods
- NEW  Woodcutter finds the house
- NEW  Woodcutter defeats the wolf
- NEW  Red helps grandmother

### 3. from The wolf stops her on the path: Red ignores the warning
- NEW  Red ignores the warning
- NEW  Red picks flowers
- JOIN Wolf reaches grandmother house ~ The wolf reaches the house first (0.6)
- FUSE Wolf eats grandmother ~ The wolf swallows the grandmother (0.5)
- JOIN Woodcutter finds wolf ~ Woodcutter finds the house (0.5)
- FUSE Woodcutter kills wolf ~ Woodcutter defeats the wolf (0.5)
- FUSE Red finds grandmother ~ Red helps grandmother (0.5)

### 4. from The wolf stops her on the path: Red ignores the warning
- FUSE Red finds flowers ~ Red picks flowers (0.5)
- FUSE Wolf reaches grandmother house ~ The wolf reaches the house first (0.6)
- FUSE Wolf eats grandmother ~ The wolf swallows the grandmother (0.5)
- NEW  Wolf disguises self
- NEW  Red enters cottage
- JOIN Woodcutter finds wolf ~ Woodcutter finds the house (0.5)
- FUSE Woodcutter defeats wolf ~ Woodcutter defeats the wolf (1)

### 5. from The wolf stops her on the path: Wolf asks Red about her destination
- NEW  Wolf asks Red about her destination
- NEW  Red answers the wolf
- NEW  Wolf suggests picking flowers
- JOIN Red picks flowers ~ Red picks flowers (1)
- FUSE Wolf reaches grandmother's house ~ The wolf reaches the house first (0.6)
- NEW  Woodcutter enters grandmother's house
- NEW  Woodcutter sees wolf
- NEW  Wolf flees

### 6. from The wolf stops her on the path: Wolf asks Red about her destination
- NEW  Red answers truthfully
- NEW  Wolf directs Red off path
- JOIN Red gathers flowers ~ Red stops to gather flowers (0.75)
- FUSE Wolf reaches grandmother house ~ The wolf reaches the house first (0.6)
- FUSE Wolf eats grandmother ~ The wolf swallows the grandmother (0.5)
- FUSE Woodcutter finds wolf ~ Woodcutter finds the house (0.5)
- FUSE Woodcutter defeats wolf ~ Woodcutter defeats the wolf (1)
- NEW  Woodcutter frees grandmother
- NEW  Red meets grandmother
