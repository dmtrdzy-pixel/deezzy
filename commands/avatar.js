import { createPrefixCommand } from "../lib/prefix-command-utils.js";

export default createPrefixCommand("avatar", async (message) => {
  const user = message.mentions.users.first() ?? message.author;
  const avatar = user.displayAvatarURL({ size: 1024 });
  return message.reply({ content: `Avatar de **${user.tag}** : ${avatar}` });
});
