"""Personal and shared memory: supply sensory input and choose eligible visits."""

from qdrant_edge import FieldCondition, Filter, MatchValue


def sensory_input(warning):
    """A selected warning suppresses this opening. Otherwise supply 30 Hz."""
    if warning is None:
        return 30.0
    return 0.0


def fork_inputs(left_warning, right_warning):
    """Map the left and right openings to the corresponding input channels."""
    left_hz = sensory_input(left_warning)
    right_hz = sensory_input(right_warning)
    return left_hz, right_hz


def scope(world, protocol, fly, shared=False):
    """Use compatible observations from the current memory scope."""
    must = [
        FieldCondition("world", match=MatchValue(world)),
        FieldCondition("protocol", match=MatchValue(protocol)),
    ]
    if shared:
        must.append(FieldCondition("source_group", match=MatchValue("A")))
    else:
        must.append(FieldCondition("source_fly", match=MatchValue(fly)))
    return Filter(must=must)
