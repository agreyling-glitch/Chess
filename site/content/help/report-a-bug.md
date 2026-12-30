---
title: "Report a bug"
description: "Send a bug report from the board or the startup error screen and choose which details to share."
category: "settings"
keywords: [bug report, feedback, privacy, diagnostics, startup, freeze, PGN, email, reference]
aliases: ["/help/optional-usage-statistics/"]
weight: 70
---

Choose **Help → Report a bug…** in Ironwood. If the app fails to load, use the report button on the startup error screen. Ironwood does not send usage analytics or automatic error reports.

## Describe the problem

Explain what you did, what you expected and what happened instead. For example, “I opened a saved game, selected move 12 and clicked Play. The board stayed on move 12 even though the move list advanced.”

Ironwood includes the app version. Enter a **Reply email** if you would like the owner to contact you. Leave out passwords, connection tokens and private notes.

## Choose what to include

- **Diagnostics** start unchecked. Review the browser, operating system, display mode and affected area before deciding whether to include them. On the startup screen, you may also see the stage that failed, the type of failure and an HTTP status code.
- **Attach current game** is available from the board. Select it and expand **Preview game PGN** to check the moves, player names and other details. Clear the checkbox to leave the game out. The PGN limit is 64 KiB. This dialog does not accept screenshots.

## Send and keep your reference

Choose **Send report** while connected to the internet. When the report arrives, Ironwood shows a reference beginning with **MT-**. Keep it for follow-up. If sending fails, check your connection and retry from the same dialog.

The shared MonkeyTactics feedback service stores reports on Cloudflare for review in a private owner inbox. Individual email alerts contain only the app name, reference and private link.

We keep open reports while we investigate. Daily cleanup deletes resolved or closed reports 90 days after their last update and spam 7 days after the owner confirms it. We delete any attached game with the report. See the [privacy notice](/privacy/) for details.
