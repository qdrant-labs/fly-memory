"""Personal and shared memory: supply sensory input and choose eligible visits."""

from qdrant_edge import FieldCondition, Filter, MatchValue


def sensory_input(warning):
    """A selected warning suppresses this opening. Otherwise supply 30 Hz."""
    # TODO (hands-on 1): Return 30 Hz when warning is None and 0 Hz otherwise.
    raise NotImplementedError("Implement sensory_input() in pipeline.py.")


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
    # TODO (hands-on 2): For shared memory, match source_group="A". For personal memory, match source_fly.
    must.append(FieldCondition("source_fly", match=MatchValue(fly)))
    return Filter(must=must)
