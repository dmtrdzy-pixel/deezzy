import {
  SlashCommandBuilder,
  MessageFlags,
  ContainerBuilder,
  TextDisplayBuilder,
  SeparatorBuilder,
  SeparatorSpacingSize,
} from "discord.js";

const ALLOWED_USER_ID = "1289258445848969260";

export default {
  data: new SlashCommandBuilder()
    .setName("dzy")
    .setDescription("Affiche du code JavaScript fonctionnel."),

  async execute(interaction) {
    if (interaction.user.id !== ALLOWED_USER_ID) {
      return interaction.reply({
        content: "❌ Tu n'as pas accès à cette commande.",
        flags: MessageFlags.Ephemeral,
      });
    }

    const code = [
      "import crypto from 'node:crypto';",
      "",
      "function generateId(length = 16) {",
      "  const bytes = crypto.randomBytes(length);",
      "  return bytes.toString('hex');",
      "}",
      "",
      "function createUserToken(username) {",
      "  const id = generateId(12);",
      "  const timestamp = Date.now();",
      "",
      "  return {",
      "    username,",
      "    id,",
      "    createdAt: new Date(timestamp).toISOString()",
      "  };",
      "}",
      "",
      "const user = createUserToken('DeeZzy');",
      "",
      "console.log('Utilisateur créé :');",
      "console.log(user);"
    ].join("\n");

    const ticks = String.fromCharCode(96).repeat(3);

    const container = new ContainerBuilder()
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "## [💻](https://discord.com/assets/c66649a1b3353499.svg) DeeZzy Code"
        )
      )
      .addSeparatorComponents(
        new SeparatorBuilder()
          .setDivider(true)
          .setSpacing(SeparatorSpacingSize.Small)
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          "**Voici un exemple de code JavaScript réellement fonctionnel.**"
        )
      )
      .addTextDisplayComponents(
        new TextDisplayBuilder().setContent(
          ticks + "js\n" + code + "\n" + ticks
        )
      );

    await interaction.reply({
      flags: MessageFlags.IsComponentsV2,
      components: [container],
    });
  },
};