import { EmbedBuilder, PermissionFlagsBits } from "discord.js";

const LOCKED_PERMISSIONS = {
  SendMessages: false,
  AddReactions: false,
  CreatePublicThreads: false,
  CreatePrivateThreads: false,
  SendMessagesInThreads: false,
};

const LOCKED_PERMISSION_BITS = Object.keys(LOCKED_PERMISSIONS).map(
  (name) => PermissionFlagsBits[name],
);

export default {
  name: "lock",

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
    const alreadyLocked = LOCKED_PERMISSION_BITS.every((permission) =>
      overwrite?.deny.has(permission),
    );

    if (alreadyLocked) {
      const description = member
        ? `[ℹ️](https://discord.com/assets/c263a344ff649ead.svg) **<#${message.channel.id}> lui est déjà verrouillé.**`
        : `[ℹ️](https://discord.com/assets/c263a344ff649ead.svg) **<#${message.channel.id}> est déjà verrouillé.**`;

      return message.reply({
        embeds: [new EmbedBuilder().setColor("#3498DB").setDescription(description)],
      });
    }

    await message.channel.permissionOverwrites.edit(target, LOCKED_PERMISSIONS);

    const description = member
      ? `[✅](https://discord.com/assets/43b7ead1fb91b731.svg) **<#${message.channel.id}> lui a été verrouillé.**`
      : `[✅](https://discord.com/assets/43b7ead1fb91b731.svg) **<#${message.channel.id}> a bien été verrouillé.**`;

    return message.reply({
      embeds: [new EmbedBuilder().setColor("#2ECC71").setDescription(description)],
    });
  },
};
