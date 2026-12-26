# Channels for X

A Chrome extension with five new ways to read your X (Twitter) home feed. It sorts the posts of your own feed into channels: Launches, Findings, Takes, Hits, Show-offs and The rest.

![The Channels view](docs/channels.png)

## Install

1. [Download the ZIP file](https://github.com/vidhanm/x-channels/archive/refs/heads/main.zip) and open it.
2. Open `chrome://extensions` in Chrome.
3. Turn on **Developer mode** (top right).
4. Click **Load unpacked** and choose the `extension` folder.
5. Open or reload [x.com/home](https://x.com/home).

Keep the folder. Chrome reads the extension from it. The same steps should work in Edge, Brave and other browsers that are based on Chrome.

**Firefox and Zen (140 or newer), for a test:** open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on** and choose `extension/manifest.json`. The browser removes it when you close it.

## Choose a view

Click the name of the view at the top left of X, or click the button of the extension in the toolbar. **Normal X** brings back the usual page at any time.

| View | What it does |
| --- | --- |
| **Channels** | A list of channels at the left, as in Slack. A line shows where you stopped. |
| **Tabs** | X as you know it, with a tab for each channel. |
| **Columns** | All channels next to each other. |
| **Day page** | One page for each day, for 1, 2 or 5 minutes of reading. It has an end. |
| **Stories** | Normal X, with a row of circles on top. |

| Tabs | Columns |
| --- | --- |
| ![Tabs](docs/tabs.png) | ![Columns](docs/columns.png) |
| **Day page** | **Stories** |
| ![Day page](docs/day.png) | ![Stories](docs/stories.png) |

The people and posts in these pictures are invented.

## Good to know

- **The channels start small.** They contain only posts that X has already loaded for you. Scroll normal X to add more. The extension keeps the posts of the last 30 days, up to 4,000.
- **My people.** Open a post in the Channels view and click **Add to my people**, or type a name in the toolbar button.
- **A post in the wrong channel?** Open it and choose a different channel. The sorting uses simple English word rules ([sort.js](extension/sort.js)), so it makes mistakes, and posts in other languages mostly go to The rest.
- **Keys.** `J` and `K` go through the posts in the Channels view. The arrow keys go through the stories. `Esc` closes.
- It follows the light or dark theme of X. On a very narrow window you see normal X.

## Privacy

The short version of the [privacy policy](PRIVACY.md):

- Your posts stay in your browser. The extension has no server and no tracking, and it sends nothing.
- It does not save posts from protected accounts.
- **Delete posts** in the toolbar button removes all saved posts.
- It never scrolls, likes, follows or posts for you.

## Limits

This is not a product of X, and X does not support it. It reads the data inside the X page, so a change by X can stop it. If the channels stay empty, use Normal X and [open an issue](https://github.com/vidhanm/x-channels/issues).

## Development

There is no build step and there are no dependencies. The tests need Node 22 and [Chrome for Testing](https://googlechromelabs.github.io/chrome-for-testing/). They use a stand-in for the X page and never contact X.

```sh
CHROME="/path/to/Chrome for Testing" npm test
FIREFOX="/path/to/firefox" npm run test:firefox
```

`reader.js` reads the loaded posts, `sort.js` chooses the channel, and `view.js` draws the views.

## License

[MIT](LICENSE)
