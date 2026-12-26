import { PermissionFlagsBits } from "discord.js";
import { createPrefixCommand } from "../lib/prefix-command-utils.js";
import { startEmbedBuilder } from "../lib/embed-builder.js";

export default createPrefixCommand("embed", async (message) => {
  if (!message.guild || !message.member) {
    await message.reply("Cette commande doit être utilisée dans un serveur.");
    return false;
  }

  if (!message.member.permissions.has(PermissionFlagsBits.Administrator)) {
    try {
      await message.author.send(
        "Vous n'avez pas les permissions pour utiliser cette commande.",
      );
    } catch {
      await message.reply(
        "Vous n'avez pas les permissions pour utiliser cette commande.",
      );
    }
    return false;
  }

  await startEmbedBuilder(message);
  return true;
});
