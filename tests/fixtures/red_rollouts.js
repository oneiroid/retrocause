// Hand-written rollouts for the Red seed, in the shape a rollout prompt asks
// for: one event per line, `| end` on the last. Written by Claude to exercise
// tests/align.test.js, NOT model output: they test the mechanism (fuse, rejoin,
// refuse), not how often a model produces each case.
module.exports = [
  {
    name: "retelling of the told story",
    from: "red_tell",
    expect: "fuses everywhere, adds nothing",
    text: `The wolf points out the flowers by the path.
Red steps off the path.
Red stops to gather flowers.
The wolf reaches the house first.
The wolf pretends to be Red at the door.
The wolf swallows the grandmother.
The wolf takes her place in the bed.
Red reaches the house.
Red asks about her grandmother's big ears, eyes and hands.
The wolf springs out of bed and swallows Red.
The wolf falls asleep and snores.
A woodcutter hears the snoring and goes in.
The woodcutter cuts them free.
The woodcutter kills the wolf. | end`,
  },
  {
    name: "another route to the same door",
    from: "red_meet",
    expect: "one new event, then rejoins the told story where the wolf reaches the house",
    text: `A woodcutter passing by tells the wolf where the grandmother lives.
The wolf reaches the grandmother's house first.
The wolf pretends to be Red at the door.
The wolf swallows the grandmother.
The wolf takes her place in the bed.
Red reaches the house.
Red asks about her grandmother's big ears, eyes and hands.
The wolf springs out of bed and swallows Red.
The wolf falls asleep and snores.
The woodcutter hears the snoring and goes in.
The woodcutter cuts them free.
The woodcutter kills the wolf. | end`,
  },
  {
    name: "look-alike events in a different world",
    from: "red_tempt",
    expect: "no fuse: 'Red reaches the house' and 'pretends to be Red at the door' match told events one at a time, but what follows differs",
    text: `Red keeps to the path and walks on.
Red reaches the house before the wolf.
The wolf knocks and pretends to be Red at the door.
The grandmother does not open the door.
The wolf goes back into the woods hungry. | end`,
  },
  {
    name: "refusal",
    from: "red_meet",
    expect: "the refusal never fuses with 'Red tells the wolf'; the ending fuses with the told ending",
    text: `Red refuses to tell the wolf where she is going.
The wolf follows Red at a distance.
Red reaches the house.
Red bars the door.
The wolf climbs onto the roof.
The woodcutter hears the noise and comes.
The woodcutter kills the wolf. | end`,
  },
  {
    name: "paraphrase of route 2",
    from: "red_meet",
    expect: "should fuse into route 2's new node and rejoin; word overlap may miss the paraphrase",
    text: `A woodcutter tells the wolf where the grandmother lives.
The wolf runs ahead to the grandmother's house.
The wolf tricks the grandmother into opening the door.
The wolf eats the grandmother.
The wolf takes her place in the bed.
Red reaches the house.
The wolf springs out of bed and swallows Red. | end`,
  },
];
