/** "Create Expressions", the permission Discord asks for when someone adds a soundboard sound. */
export const CREATE_EXPRESSIONS = 1n << 43n;
const ADMINISTRATOR = 1n << 3n;

export function canAddSounds(permissions: string | undefined): boolean {
  if (!permissions || !/^\d+$/.test(permissions)) return false;
  return (BigInt(permissions) & (CREATE_EXPRESSIONS | ADMINISTRATOR)) !== 0n;
}

const sound = { type: 3, name: "sound", description: "Start typing to search", required: true, autocomplete: true, max_length: 100 };

/** Sent to Discord by `npm run discord:register`. */
export const COMMANDS = [
  { type: 1, name: "clip", description: "Post a sound from SoundClip", options: [sound], contexts: [0, 1], integration_types: [0] },
  {
    type: 1,
    name: "addclip",
    description: "Add a sound from SoundClip to this server's soundboard",
    options: [sound],
    contexts: [0],
    integration_types: [0],
    // Hides the command from people who couldn't add a sound themselves. The server checks again.
    default_member_permissions: String(CREATE_EXPRESSIONS),
  },
];
