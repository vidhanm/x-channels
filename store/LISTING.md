# Text for the store pages

**Name:** Channels for X

**Summary:** Five new ways to read your X home feed. Your posts stay on your computer.

**Category:** Chrome: Social networking. Firefox: Social & Communication.

**Description:**

Channels for X sorts the posts that X has already loaded for you into channels: Launches, Findings, Takes, Hits, Show-offs and The rest. Choose one of five views:

- Channels: a list of channels at the left, with a line where you stopped.
- Tabs: X as you know it, with a tab for each channel.
- Columns: all channels next to each other.
- Day page: one page for each day, with an end.
- Stories: normal X, with a row of circles on top.

One click brings back normal X. Simple English word rules sort the posts, so some posts go to the wrong channel. You can move them.

Your posts stay in your browser. The extension has no server and no tracking. It never scrolls, likes, follows or posts for you.

This extension is not made or supported by X Corp. The people and posts in the pictures are invented.

**Privacy policy:** https://github.com/vidhanm/x-channels/blob/main/PRIVACY.md
**Support:** https://github.com/vidhanm/x-channels/issues
**License (Firefox):** MIT

## Chrome: privacy tab

- **Single purpose:** Show the posts of the X home feed in different views.
- **storage:** Saves the chosen view, the chosen people and the posts of the last 30 days in the browser.
- **Host permission x.com:** The extension reads the loaded posts on the X home page and draws the views there. It works on no other site.
- **Remote code:** No.
- **Data use:** The extension handles website content (the posts on the page) only on the computer of the user. Tick "Website content", and tick all three statements at the end.

## Firefox: note for the reviewer

There is no build step and no minified code. Every value from the page goes through an escape function before `innerHTML`; `test/view.test.mjs` checks this with a hostile post. The extension needs an X account: open x.com/home and use the switch at the top left.
