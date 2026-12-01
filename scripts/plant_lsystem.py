"""A small stochastic, parametric, bracketed L-system with a 2-D turtle.

Modules are tuples such as ("F", length, width). Productions map a symbol to a function that
receives the module parameters and the seeded random source and returns the successor modules.
All modules are rewritten in parallel at each step, as in The Algorithmic Beauty of Plants, §1.
"""
from dataclasses import dataclass
from math import cos, radians, sin


@dataclass(frozen=True)
class Segment:
    start: tuple[float, float]
    end: tuple[float, float]
    width: float
    depth: int      # bracket nesting, which is also the branch order
    index: int      # drawing order along the derivation


@dataclass(frozen=True)
class Apex:
    point: tuple[float, float]
    heading: float
    depth: int
    params: tuple


def derive(axiom, productions, steps, rng):
    word = list(axiom)
    for _ in range(steps):
        successor = []
        for module in word:
            rule = productions.get(module[0])
            successor.extend(rule(*module[1:], rng=rng) if rule else [module])
        word = successor
    return word


def interpret(word, start, heading=0.0, toward=None, bend=0.0):
    """Draw F(length, width); turn with +(angle) and -(angle); push and pop with [ and ].

    With `toward`, each F turns the heading toward that direction in proportion to its length,
    a planar version of the book's tropism vector.
    """
    x, y = start
    stack, segments, apices = [], [], []
    for symbol, *params in word:
        if symbol == "F":
            length, width = params
            if toward is not None:
                heading += bend * length * sin(radians(toward - heading))
            end = (x + sin(radians(heading)) * length, y - cos(radians(heading)) * length)
            segments.append(Segment((x, y), end, width, len(stack), len(segments)))
            x, y = end
        elif symbol == "+":
            heading += params[0]
        elif symbol == "-":
            heading -= params[0]
        elif symbol == "[":
            stack.append((x, y, heading))
        elif symbol == "]":
            x, y, heading = stack.pop()
        else:
            apices.append(Apex((x, y), heading, len(stack), (symbol, *params)))
    return segments, apices
