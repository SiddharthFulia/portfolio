// Films, worked on by our server (services/toolbox in the backend).
export const convertVideo = {
  kind: "server", job: "video-convert", accept: "video/*", verb: "Convert",
  title: "Drop a video here",
  fields: [{ id: "to", label: "Into", type: "choice", options: [["mp4", "MP4"], ["webm", "WebM"], ["mov", "MOV"], ["mkv", "MKV"]] }],
};
