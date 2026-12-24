import { EmbedBuilder, PermissionFlagsBits } from "discord.js";

const UNLOCKED_PERMISSIONS = {
  SendMessages: null,
  AddReactions: null,
  CreatePublicThreads: null,
  CreatePrivateThreads: null,
  SendMessagesInThreads: null,
};

const LOCKED_PERMISSION_BITS = Object.keys(UNLOCKED_PERMISSIONS).map(
  (name) => PermissionFlagsBits[name],
);

export default {
  name: "unlock",

  async execute(message) {
    if (!message.member?.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setColor("#E74C3C")
            .setDescription(
              "**❌** **Vous avez besoin des permissions suivantes pour utiliser cette commande : Gérer les rôles.**",
            ),
        ],
      });
    }

    const member = message.mentions.members.first();
    const target = member ?? message.guild.roles.everyone;
    const overwrite = message.channel.permissionOverwrites.cache.get(target.id);
    const alreadyUnlocked = LOCKED_PERMISSION_BITS.every(
      (permission) =>
        !overwrite?.deny.has(permission) && !overwrite?.allow.has(permission),
    );

    if (alreadyUnlocked) {
      const description = member
        ? `[ℹ️](https://discord.com/assets/c263a344ff649ead.svg) **#${message.channel.name} lui est déjà déverrouillé.**`
        : `[ℹ️](https://discord.com/assets/c263a344ff649ead.svg) **#${message.channel.name} est déjà déverrouillé.**`;

      return message.reply({
        embeds: [new EmbedBuilder().setColor("#3498DB").setDescription(description)],
      });
    }

    await message.channel.permissionOverwrites.edit(target, UNLOCKED_PERMISSIONS);

    const description = member
      ? `[✅](https://discord.com/assets/43b7ead1fb91b731.svg) **#${message.channel.name} lui a été déverrouillé.**`
      : `[✅](https://discord.com/assets/43b7ead1fb91b731.svg) **#${message.channel.name} a bien été déverrouillé.**`;

    return message.reply({
      embeds: [new EmbedBuilder().setColor("#2ECC71").setDescription(description)],
    });
  },
};
