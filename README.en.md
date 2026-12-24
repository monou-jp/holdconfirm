# HoldConfirm

**Stop accidental deletes and other irreversible actions.**

People stop reading "Are you sure?" dialogs once they have seen them a few times. HoldConfirm lets you pick a confirmation that fits how serious the action is: **press and hold**, **type the name**, **a few seconds to undo**, or **a confirm dialog**. You add one attribute to a button, and that is all.

日本語: [README.md](README.md) ・ Demo: <https://monou-jp.github.io/holdconfirm/> (Japanese)

## Features

- Add an attribute to a button. Your existing click handlers, form submits, links, and React or Vue handlers keep working as before. HoldConfirm re-dispatches the original click after the user confirms.
- `hold`: progress fills while the button is held. Letting go cancels.
- `undo`: the action runs after a few seconds unless the user clicks **Undo** or presses Esc.
- `type`: the user must type a word, such as the record's name, before the confirm button is enabled.
- `ask`: a dialog that opens with **Cancel** focused, so pressing Enter repeatedly never confirms.
- Keyboard users can hold Space or Enter. Screen-reader and voice-control users get a dialog instead of a hold.
- A promise API: `await HoldConfirm.ask()` and `await HoldConfirm.undo()`.
- English and Japanese text, chosen from `<html lang>`. You can change the text, timing, and colors. Works with a strict CSP (nonce).
- No dependencies. One file: about 12 KB minified, about 5 KB gzipped. TypeScript types are included.

## Install

```html
<script src="https://cdn.jsdelivr.net/gh/monou-jp/holdconfirm@v1.1.0/dist/holdconfirm.min.js" defer></script>
```

You can also download [`dist/holdconfirm.min.js`](dist/holdconfirm.min.js) and host it yourself, or run `npm install github:monou-jp/holdconfirm#v1.1.0`.

## Usage

```html
<html lang="en">
...
<button data-holdconfirm="hold">Delete</button>

<button data-holdconfirm="undo" data-holdconfirm-message="Sending the newsletter to 1,204 people.">Send</button>

<button data-holdconfirm="type" data-holdconfirm-word="acme-production"
        data-holdconfirm-message="This permanently deletes the workspace.">Delete workspace</button>

<button data-holdconfirm="ask" data-holdconfirm-ok="Reset"
        data-holdconfirm-message="Reset all settings?">Reset</button>
```

| Attribute | Default | Description |
|---|---|---|
| `data-holdconfirm` | `ask` | `hold` / `type` / `undo` / `ask` |
| `data-holdconfirm-message` | `Are you sure?` | The message. Use `&#10;` for a line break. |
| `data-holdconfirm-word` | — | The word to type. Required for `type`. |
| `data-holdconfirm-ok` | `Continue` | Text on the confirm button |
| `data-holdconfirm-cancel` | `Cancel` | Text on the cancel button |
| `data-holdconfirm-seconds` | `1.5` | How long to hold, in seconds |
| `data-holdconfirm-undo` | `5` | How long the user has to undo, in seconds |
| `data-holdconfirm-hint` | `Press and hold` | Tip shown when the button is tapped instead of held |

```js
if (await HoldConfirm.ask({ message: 'Delete 3 items?', ok: 'Delete' })) remove();
if (await HoldConfirm.ask({ message: 'Delete project?', word: 'my-app' })) removeProject();
if (await HoldConfirm.undo({ message: 'Sending email.', seconds: 5 })) send();

HoldConfirm.config({ lang: 'en', seconds: 1 });       // site-wide defaults
button.addEventListener('holdconfirm:cancel', () => {}); // also: confirm, start, release
```

You can theme it with the CSS variables `--holdconfirm-key`, `--holdconfirm-bg`, `--holdconfirm-fg`, and `--holdconfirm-toast`. To supply all of the CSS yourself, set `window.HOLDCONFIRM_CONFIG = { css: false }` before the script loads.

## Important

HoldConfirm reduces mistakes in the UI. It is **not** a security control. Always check permissions on the server.

## Development

```sh
npm install && npx playwright install chromium
npm run serve   # http://localhost:8080/
npm test
npm run build   # src/ → dist/ and docs/
```

## License

[BSD 3-Clause](LICENSE) — made by [monou.jp](https://monou.jp)
