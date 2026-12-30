---
title: "Removed PostHog analytics"
date: 2026-12-30T00:00:00-06:00
slug: "2026-12-30-privacy-and-bug-reports"
version: "v0.2.1"
description: "Ironwood no longer sends usage statistics or automatic error reports. You choose what to share when reporting a bug."
---

- We removed PostHog and the **Analytics** setting. Even if you previously opted in, Ironwood no longer sends usage statistics or automatic startup error reports.
- Open **Help → Report a bug…** or use the startup error screen to [report a problem](/help/report-a-bug/). Your reply email is optional. Diagnostics and game attachments are off by default, and you can preview both before sending.
- When you select **Send report**, your report goes to the private MonkeyTactics inbox on Cloudflare. You’ll get a reference for follow-up.
- The [Privacy page](/privacy/) is available from the site footer and the report dialog. Opening it from the dialog keeps your draft intact.
- **About Ironwood Chess** and copied diagnostics now show the build ID of the deployed version.
