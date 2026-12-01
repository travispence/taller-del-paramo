"""Pose curves for the glTF rig, sampled to ordinary glTF animation channels."""
import numpy as np

HEAD_PIVOT = np.array([.076, .102, 0])
TAKEOFF_DURATION = 1.32
LANDING_DURATION = 1.25
FLIGHT_RATE = 5.75
FLIGHT_DURATION = 6 / FLIGHT_RATE
SWIM_DURATION = 2.16
SIDES = {"Left": -1, "Right": 1}
LEG_PIVOTS = {side: np.array([-.044, -.025, sign * .029]) for side, sign in SIDES.items()}
FOOT_PIVOTS = {side: np.array([-.066, -.047, sign * .030]) for side, sign in SIDES.items()}
WING_PIVOTS = {side: np.array([.026, .064, sign * .050]) for side, sign in SIDES.items()}

TAU = 2 * np.pi


def ease(lo, hi, value):
    u = np.clip((value - lo) / (hi - lo), 0, 1)
    return u * u * (3 - 2 * u)


def mix(first, second, amount):
    return np.asarray(first) * (1 - amount) + np.asarray(second) * amount


def quaternion(x, y, z):
    """Intrinsic XYZ euler angles to glTF's x, y, z, w quaternion."""
    a, b, c = np.cos(np.array([x, y, z]) / 2)
    d, e, f = np.sin(np.array([x, y, z]) / 2)
    return (d * b * c + a * e * f, a * e * c - d * b * f,
            a * b * f + d * e * c, a * b * c - d * e * f)


def swim(time):
    cycle = time / SWIM_DURATION
    phase = TAU * cycle
    stroke = TAU * 2 * cycle
    pose = {
        "Bird": {"rotation": (.020 * np.sin(stroke), .018 * np.sin(stroke + .6),
                              .024 * np.sin(2 * stroke + .3)),
                 "translation": (.007 * np.sin(stroke), -.008 + .0035 * np.sin(2 * stroke), .0025 * np.cos(stroke))},
        "Head": {"rotation": (.015 * np.sin(phase), .13 * np.sin(phase + .3),
                              .063 * np.sin(stroke + .57) + .024 * np.sin(phase)),
                 "translation": HEAD_PIVOT + [.004 * np.sin(stroke), .002 * np.sin(stroke - .90), 0]},
        "Tail": {"rotation": (0, .027 * np.cos(stroke), .050 * np.sin(stroke - .35))},
    }
    for i, (side, sign) in enumerate(SIDES.items()):
        # The power stroke is brisk. The recovery is longer, with the webbing folded.
        t = (cycle * 2 + i * .5 + .10) % 1
        back = ease(0, .46, t) - ease(.46, 1, t)
        push = ease(0, .11, t) * (1 - ease(.37, .54, t))
        recover = ease(.47, .64, t) * (1 - ease(.83, 1, t))
        pose[side + " leg"] = {"rotation": (sign * (.07 + .20 * push), sign * .10 * back, .69 - 1.35 * back)}
        pose[side + " foot"] = {"rotation": (sign * (.11 + .18 * push), 0, 1.14 * push - .72 * recover - .21),
                               "scale": (1, 1, .94 - .55 * recover)}
        pose[side + " wing"] = {"rotation": (0, 0, 0), "weights": [0.]}
    return pose


def flight(time):
    phase = TAU * FLIGHT_RATE * time
    sweep = np.sin(phase)
    flap = .91 * sweep + .10 * np.cos(2 * phase - .35)
    pose = {
        "Bird": {"rotation": (.012 * np.sin(phase / 6), .020 * np.sin(phase / 6),
                              .079 - .026 * np.cos(phase)),
                 "translation": (0, .0045 * (1 - np.cos(phase)), 0)},
        "Head": {"rotation": (0, .019 * np.sin(phase / 6), -.115 + .017 * np.cos(phase)),
                 "translation": HEAD_PIVOT + [.028, -.041, 0]},
        "Tail": {"rotation": (0, .043 * np.sin(phase / 6), -.12 + .07 * np.sin(phase - .3))},
    }
    for side, sign in SIDES.items():
        pose[side + " wing"] = {
            "rotation": (-sign * flap, sign * (.19 + .25 * sweep), .051 + .17 * np.cos(phase - .85)),
            "weights": [.963 - .037 * sweep],
        }
        pose[side + " leg"] = {"rotation": (sign * -.37, sign * .22, -.90)}
        pose[side + " foot"] = {"rotation": (0, 0, -.14), "scale": (1, 1, .46)}
    return pose


def takeoff(time):
    start = swim(0)
    end = flight(time - TAKEOFF_DURATION)
    depart = ease(.19, 1.15, time)
    load = ease(0, .19, time) * (1 - ease(.19, .39, time))
    launch = ease(.19, .34, time) * (1 - ease(.38, .96, time))
    stroke_time = max(0, time - .21)
    # Quick load and spring, then a second push as the webbed feet leave the water.
    push = ease(.16, .29, time) * (1 - ease(.40, .56, time))
    pose = {
        "Bird": {"rotation": mix(start["Bird"]["rotation"], end["Bird"]["rotation"], depart)
                             + [0, 0, -.17 * load + .36 * launch],
                 "translation": mix(start["Bird"]["translation"], end["Bird"]["translation"], depart)
                                + [.58 * (time / TAKEOFF_DURATION) ** 1.62,
                                   -.020 * load + .164 * ease(.23, .53, time) + .116 * depart, 0]},
        "Head": {"rotation": mix(start["Head"]["rotation"], end["Head"]["rotation"], depart)
                             + [0, 0, -.18 * launch],
                 "translation": mix(start["Head"]["translation"], end["Head"]["translation"], depart)
                                + [.027 * (load + launch), -.018 * (load + launch), 0]},
        "Tail": {"rotation": mix(start["Tail"]["rotation"], end["Tail"]["rotation"], depart)
                             + [0, 0, .19 * launch]},
    }
    open_wings = ease(.12, .34, time)
    first_flaps = np.cos(TAU * 5.2 * stroke_time)
    flight_flaps = ease(.34, .67, time)
    for side, sign in SIDES.items():
        name = side + " wing"
        elevation = open_wings * (.64 * first_flaps + .35)
        pose[name] = {
            "rotation": mix((-sign * elevation, sign * .28 * open_wings, .10 * open_wings),
                            end[name]["rotation"], flight_flaps),
            "weights": mix([open_wings], end[name]["weights"], flight_flaps),
        }
        name = side + " leg"
        pose[name] = {"rotation": mix(start[name]["rotation"], end[name]["rotation"], depart)
                                  + [sign * .22 * push, 0, .92 * load - .65 * push]}
        name = side + " foot"
        pose[name] = {
            "rotation": mix(start[name]["rotation"], end[name]["rotation"], depart) + [0, 0, .72 * push],
            "scale": mix(start[name]["scale"], end[name]["scale"], depart) + [0, 0, .18 * push],
        }
    return pose


def landing(time):
    start = flight(0)
    end = swim(0)
    settle = ease(.71, LANDING_DURATION, time)
    flare = ease(0, .44, time) * (1 - settle)
    feet = ease(.17, .69, time) * (1 - settle)
    wings = ease(.74, 1.18, time)
    brake = np.sin(2.4 * np.pi * time) * flare
    pose = {
        "Bird": {"rotation": mix(start["Bird"]["rotation"], end["Bird"]["rotation"], settle)
                             + [0, 0, .35 * flare],
                 "translation": mix(start["Bird"]["translation"], end["Bird"]["translation"], settle)
                                + [0, -.035 * (ease(.83, .94, time) - ease(.96, 1.22, time)), 0]},
        "Head": {"rotation": mix(start["Head"]["rotation"], end["Head"]["rotation"], settle)
                             + [0, 0, -.25 * flare],
                 "translation": mix(start["Head"]["translation"], end["Head"]["translation"], settle)},
        "Tail": {"rotation": mix(start["Tail"]["rotation"], end["Tail"]["rotation"], settle)
                             + [0, 0, -.13 * flare]},
    }
    for side, sign in SIDES.items():
        name = side + " wing"
        pose[name] = {
            "rotation": mix(start[name]["rotation"], end[name]["rotation"], wings)
                        + [-sign * (.47 * flare + .32 * brake), sign * .37 * flare, -.28 * flare],
            "weights": mix(start[name]["weights"], end[name]["weights"], wings),
        }
        name = side + " leg"
        pose[name] = {"rotation": mix(start[name]["rotation"], end[name]["rotation"], settle)
                                  + [sign * .42 * feet, 0, 1.54 * feet]}
        name = side + " foot"
        pose[name] = {
            "rotation": mix(start[name]["rotation"], end[name]["rotation"], settle) + [0, 0, -.63 * feet],
            "scale": mix(mix(start[name]["scale"], end[name]["scale"], settle), (1, 1, 1), feet),
        }
    return pose


def animations(nodes, accessor):
    clips = []
    for name, duration, motion in (("Swim", SWIM_DURATION, swim),
                                   ("Takeoff", TAKEOFF_DURATION, takeoff),
                                   ("Flight", FLIGHT_DURATION, flight),
                                   ("Landing", LANDING_DURATION, landing)):
        times = np.linspace(0, duration, round(duration * 72) + 1, dtype="<f4")
        poses = [motion(float(t)) for t in times]
        if name in ("Swim", "Flight"):
            poses[-1] = poses[0]
        sample_times = accessor(times, 5126, "SCALAR", min=[0], max=[float(times[-1])])
        clip = {"name": name, "channels": [], "samplers": []}
        for component, properties in poses[0].items():
            for path in properties:
                track = [pose[component][path] for pose in poses]
                if path == "rotation":
                    track = [quaternion(*angles) for angles in track]
                count = len(track[0])
                samples = np.asarray(track, dtype="<f4")
                if count == 1:
                    samples = samples.reshape(-1)
                value_type = {1: "SCALAR", 3: "VEC3", 4: "VEC4"}[count]
                sample_values = accessor(samples, 5126, value_type)
                clip["channels"].append({
                    "sampler": len(clip["samplers"]),
                    "target": {"node": nodes[component], "path": path},
                })
                clip["samplers"].append({"input": sample_times, "output": sample_values, "interpolation": "LINEAR"})
        clips.append(clip)
    return clips
