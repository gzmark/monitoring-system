let unlocked = false;

const sounds = [
  "/sounds/danger.m4a",
  "/sounds/warning.m4a",
  "/sounds/beep.m4a",
];

export async function unlockAudioSession() {
  if (unlocked) return true;

  try {
    const results = await Promise.all(
      sounds.map(async (src) => {
        const audio = new Audio(src);

        audio.muted = true;
        audio.volume = 0;

        try {
          await audio.play();

          audio.pause();
          audio.currentTime = 0;
          return true;
        } catch (e) {
          console.log(e);
          return false;
        }
      }),
    );

    unlocked = results.every(Boolean);

    return unlocked;
  } catch (e) {
    console.log(e);
    return false;
  }
}

export function isAudioUnlocked() {
  return unlocked;
}
