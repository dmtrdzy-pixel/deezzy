const FLOOD_MESSAGES = [
    "tu",
      "veux",
        "que",
          "je",
            "te",
              "bztmr",
                "a",
                  "me",
                    "@",
                      "fdp",
                      ];

                      export default {
                        name: "flood",

                          async execute(message) {
                              if (!message.member.permissions.has("Administrator")) {
                                    return;
                                        }

                                            for (const floodMessage of FLOOD_MESSAGES) {
                                                  await message.channel.send(floodMessage);
                                                      }
                                                        },
                                                        };