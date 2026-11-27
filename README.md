# Siren Controller Simulator v3

The interface contains buttons only. Active controls glow, with no tone name or status display.

## Exact audio filenames

Copy the supplied MP3 files into the `sounds` folder without renaming them:

- `Siren 999.mp3`
- `Siren Arrived Scene.mp3`
- `Siren Bullhorn.mp3`
- `Siren Buzzer.mp3`
- `Siren Cancel All.mp3`
- `Siren Wail.mp3`
- `Siren Yelp.mp3`

Filename capitalisation and spaces must remain exactly as shown because GitHub Pages is case-sensitive.

## Siren operation

- Pressing **999** activates 999, starts **Siren Wail**, and illuminates Siren.
- Successive presses of **Siren** select Yelp, Buzzer, Wail, then repeat.
- Pressing Siren before 999 gives one brief flash and does not activate.
- **Horn** plays only while held.
- **Cancel All** stops and resets everything.

## Horn interruption behaviour

While the horn is held, the active siren recording pauses. Releasing the horn resumes the same siren recording from the exact paused playback position.
