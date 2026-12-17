# Ajo

A tracker for the organiser of an ajo (esusu): a rotating savings group where everyone pays in each round and one member collects the pot.

The app only keeps the record. It never moves money. There are no accounts, and everything stays on the phone.

## What it does

- **Home:** this round's pot, who has paid, who is late, and who collects next.
- **Groups:** every group with its progress and next payout.
- **Ledger:** all money in and payouts across groups, day by day, with the amount you are holding.
- **Group page:** members (owing and paid), payout order, and the group's ledger.
- **Member page:** status, history, and Call / WhatsApp / Remind.
- **Record Payment:** a contribution (full, half or any amount; cash, transfer or POS) or a payout, then a success screen with Share receipt and Undo.
- **Settings:** Appearance (Automatic, Light, Dark), Hide amounts, and Reset sample data.

On first launch it loads three sample groups. Office Esusu and Family Ajo are view-only examples.

Not built yet: onboarding, creating a group, swap turns, receipt photos, and app lock.

## Run it

```bash
npm install
```

```bash
npx expo start
```

Then open it in Expo Go, an emulator, or a browser (press `w`).

## Check it

```bash
npx tsc --noEmit
```

```bash
npx expo lint
```

```bash
npm test
```

## How it is built

- Expo SDK 58, React Native, expo-router (routes in `src/app`)
- Reanimated springs for motion, expo-linear-gradient, react-native-svg
- Inter font
- Data: one JSON document kept in the SQLite-backed `localStorage` from `expo-sqlite`

| Folder | What's in it |
| --- | --- |
| `src/domain` | Rounds, dates, money formatting, sample data, and tests |
| `src/store` | App state and saving |
| `src/theme` | Colours, type, radii, springs, light and dark |
| `src/components` | Buttons, cards, rows, sheets, tab bar |
