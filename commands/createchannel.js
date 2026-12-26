import { ChannelType, PermissionFlagsBits } from "discord.js";
import { createPrefixCommand, requirePermissions } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("createchannel", async (message, args) => {
  if (!await requirePermissions(message, PermissionFlagsBits.ManageChannels)) return;
  const name = args.join(" ").trim();
  if (!name || name.length > 100) {
    return message.reply("❌ Indiquez un nom de salon de 1 à 100 caractères. Utilisation : +createchannel <nom>");
  }
  const channel = await message.guild.channels.create({ name, type: ChannelType.GuildText });
  return message.reply(`✅ Salon ${channel} créé.`);
});
