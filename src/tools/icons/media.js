// The small picture of each tool on this shelf: slug -> lucide icon.
import {
  Activity, Aperture, AudioLines, AudioWaveform, ChartNoAxesColumn, Clapperboard, CloudRain, Crop, Drum, Ear, FastForward, FileAudio, FileAudio2, FileVideo, FileVideo2, Film, Gauge, Grid2x2, Guitar, Hand, Headphones, ImagePlay, KeyboardMusic, ListMusic, Mic, MicVocal, Minimize2, MonitorPlay, MonitorUp, Music, Repeat, Rewind, RotateCw, Scaling, Scissors, ScrollText, Target, Volume2, VolumeX, Webcam,
} from "lucide-react";

export default {
  "sound-editor": AudioLines, "join-sounds": ListMusic, "change-volume": Volume2, "speed-and-pitch": Gauge, "remove-silence": MicVocal, "reverse-sound": Rewind, "loop-maker": Repeat, "sound-to-wav": FileAudio, "waveform-picture": AudioWaveform, "sound-spectrum": ChartNoAxesColumn,
  "voice-recorder": Mic, "screen-recorder": MonitorUp, "camera-recorder": Webcam, "photo-booth": Aperture,
  "instrument-tuner": Target, "chord-finder": Guitar, "online-piano": KeyboardMusic, "drum-machine": Drum, "tap-tempo": Hand, "tone-generator": Activity, "noise-player": CloudRain, "hearing-test": Ear, "sound-board": Grid2x2, teleprompter: ScrollText,
  "convert-video": FileVideo2, "mov-to-mp4": Clapperboard, "webm-to-mp4": MonitorPlay, "compress-video": Minimize2, "trim-video": Scissors, "crop-video": Crop, "resize-video": Scaling, "rotate-video": RotateCw, "video-speed": FastForward, "mute-video": VolumeX, "video-to-gif": ImagePlay, "video-to-mp3": Music,
  "convert-audio": FileAudio2, "m4a-to-mp3": FileVideo, "wav-to-mp3": Film, "even-loudness": Headphones,
};
