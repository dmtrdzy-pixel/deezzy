# Bot Discord

Bot minimal en Node.js avec `discord.js`. Les commandes `.js` du dossier
`commands/` sont chargées automatiquement puis synchronisées avec Discord au
démarrage. L’événement `InteractionCreate` distribue les commandes reçues.

## Démarrer

Le token est déjà configuré dans les secrets Replit sous `DISCORD_TOKEN`.
Pour une installation locale, copiez `.env.example` vers `.env`, puis ajoutez
le token dans ce fichier.

```sh
pnpm install
pnpm --filter @workspace/discord-bot start
```

Le bot doit être invité sur votre serveur avec les portées `bot` et
`applications.commands`. La commande `/ping` sert à confirmer que les
interactions fonctionnent.
