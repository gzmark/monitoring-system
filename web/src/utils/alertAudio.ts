import { isAudioUnlocked } from "./audioSession";

let activeAudio: HTMLAudioElement | null = null;
let activeType: "warning" | "critical" | "beep" | null = null;

//const criticalAudio = new Audio("/sounds/danger.m4a");
const criticalAudio = "/sounds/danger.m4a";
//const warningAudio = new Audio("/sounds/warning.m4a");
const warningAudio = "/sounds/warning.m4a";
//const beepAudio = new Audio("/sounds/beep.m4a");
//const beepAudio = "/sounds/beep.m4a";

//criticalAudio.preload = "auto";
//warningAudio.preload = "auto";
//beepAudio.preload = "auto";

function createAudio(src: string) {
  const audio = new Audio(src);

  audio.preload = "auto";

  return audio;
}

export function stopAlertAudio() {
  if (!activeAudio) return;

  //activeAudio.pause();
  //activeAudio.currentTime = 0;

  activeAudio.pause();
  //activeAudio.src = "";
  //activeAudio.load();
  activeAudio.currentTime = 0;

  activeAudio = null;
  activeType = null;
}

export async function playAlertLoop(
  type: "warning" | "critical",
) {
  if (!isAudioUnlocked()) {
    return;
  }

  // already playing same sound
  if (
    activeAudio &&
    activeType === type
    //&&
    //!activeAudio.paused
  ) {
    return;
  }

  stopAlertAudio();

  const audio =
    type === "critical"
      ? createAudio(criticalAudio)
      : createAudio(warningAudio);

  audio.loop = true;
  audio.volume = 0.8;
  //audio.currentTime = 0;

  activeAudio = audio;
  activeType = type;

  try {
    await audio.play();
  } catch (err: any) {
    // ignore abort errors caused by fast rerenders
    if (err?.name !== "AbortError") {
      console.error("Audio playback failed:", err);
    }
  }
}

// export async function playAlertBeep() {
//   if (!isAudioUnlocked()) {
//     return;
//   }

//   if (
//     activeAudio &&
//     activeType === "beep" &&
//     !activeAudio.paused
//   ) {
//     return;
//   }

//   stopAlertAudio();

//   const audio = beepAudio;

//   audio.loop = false;
//   audio.volume = 0.8;
//   //audio.currentTime = 0;

//   activeAudio = audio;
//   activeType = "beep";

//   try {
//     await audio.play();
//   } catch (err: any) {
//     if (err?.name !== "AbortError") {
//       console.error("Audio playback failed:", err);
//     }
//   }
// }