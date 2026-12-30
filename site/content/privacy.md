---
title: "Privacy"
layout: "privacy"
description: "Ironwood sends no usage analytics or automatic error reports. You decide whether to send a bug report and what to include."
---

## On your device

The built-in chess engine runs on your device. Your browser stores your saved games, annotations, and display preferences locally. You can back up or clear your saved games from **Game library**.

## Online play

When you play or chat on Lichess or the Free Internet Chess Server (FICS), Ironwood sends your moves and chat messages to that service.

## Bug reports

Open **Help → Report a bug…** on the board or use the report button on the startup error screen. Ironwood sends a report only when you choose **Send report**. Each report includes your description, the app name and version, and an ID that prevents duplicate submissions if you retry.

You can choose to include any of the following.

- **Reply email** lets the owner contact you about the problem.
- **Diagnostics** include your browser, operating system, display mode, and where the problem occurred. For startup errors, they may also include the stage that failed, the type of failure, and an HTTP status code.
- **Current game** attaches a PGN file up to 64 KiB from the board. It can include moves, player names, and annotations.

Diagnostics and game attachments are off by default. You can preview both before sending. Leave out passwords, connection tokens, and private notes. The dialog does not accept screenshots.

## Storage and access

The MonkeyTactics feedback service stores reports in Cloudflare D1. Cloudflare processes your network request. The service uses your IP address to limit repeated submissions and leaves it out of the stored report.

The owner reviews reports in a private inbox. Individual email alerts include only the app name, report reference, and a private link.

Keep the reference beginning with **MT-** if you need to follow up.

## How long we keep reports

We keep new reports and reports under investigation while they remain open. A daily cleanup deletes resolved or closed reports 90 days after their last update. If the owner reopens a report, the countdown stops.

We delete spam 7 days after the owner confirms it. An automatic spam flag alone never starts that countdown.

When we delete a report, we also delete its reply email address, diagnostics, attached game and internal notes.

[How to report a bug](/help/report-a-bug/) · [Return to Ironwood](/play/)
