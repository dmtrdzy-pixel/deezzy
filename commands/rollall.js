import { PermissionFlagsBits } from "discord.js";
import {
  canManageRole,
  createPrefixCommand,
  requireMentionedRole,
  requirePermissions,
} from "../lib/prefix-command-utils.js";

const BATCH_SIZE = 10;
const BATCH_DELAY_MS = 500;

export default createPrefixCommand("rollall", async (message) => {
  if (!await requirePermissions(
    message,
    PermissionFlagsBits.Administrator,
    PermissionFlagsBits.ManageRoles,
  )) return;
  const role = await requireMentionedRole(message);
  if (!role || !await canManageRole(message, role, { requireAdministrator: true })) return;

  const members = await message.guild.members.fetch();
  let added = 0;
  let failed = 0;
  const eligible = [...members.values()].filter(
    (member) => !member.user.bot && !member.roles.cache.has(role.id),
  );

  for (let index = 0; index < eligible.length; index += BATCH_SIZE) {
    const batch = eligible.slice(index, index + BATCH_SIZE);
    const results = await Promise.allSettled(batch.map((member) => member.roles.add(role)));
    for (const result of results) {
      if (result.status === "fulfilled") added += 1;
      else failed += 1;
    }
    if (index + BATCH_SIZE < eligible.length) {
      await new Promise((resolve) => setTimeout(resolve, BATCH_DELAY_MS));
    }
  }

  return message.reply(
    `✅ Rôle ${role} ajouté à **${added}** membre(s).${failed ? ` Échecs : **${failed}**.` : ""}`,
  );
});
