import { PermissionFlagsBits } from "discord.js";
import { createPrefixCommand, requirePermissions } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("deletechannel", async (message) => {
  if (!await requirePermissions(
    message,
    PermissionFlagsBits.ManageChannels,
    [PermissionFlagsBits.ManageChannels, PermissionFlagsBits.SendMessages],
  )) return;
  await message.channel.delete(`Supprimé par ${message.author.tag}`);
  return true;
});
