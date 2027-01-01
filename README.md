# DeleTen

Ten random photos a day. Swipe left to delete, right to keep.

- `app/` – the app (Expo SDK 58, React Native, TypeScript), one codebase for iOS and Android
- `docs/` – static product page, published with GitHub Pages at https://jensvog.github.io/DeleTen/

## Build for iPhone

Needs Xcode with the iOS platform component, and an Apple ID added under Xcode > Settings > Accounts.

```bash
cd app
npm install
bundle install
npx expo prebuild -p ios --no-install
(cd ios && bundle exec pod install)
open ios/DeleTen.xcworkspace
```

In Xcode choose the DeleTen target > Signing & Capabilities > your team, pick your iPhone, and run
with the Release configuration (Product > Scheme > Edit Scheme) so that it works without a dev server.

CocoaPods is installed inside the project (`app/Gemfile`). `app/ios` is generated: change `app/app.json` instead.

## Checks

`npm run typecheck` and `npm test` in `app/`.

## Android: not ready to ship

`expo-media-library` deletes photos **permanently** on Android, so `src/photos.ts` refuses to delete there.
It first needs a small native module based on `MediaStore.createTrashRequest`.
