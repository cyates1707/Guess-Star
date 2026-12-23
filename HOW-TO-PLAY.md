# Guesstar: install and play

## Play online

Open **https://cyates1707.github.io/Guess-Star/** and enter the passcode you were given. Each browser asks once.

## Install (first time, Mac)

1. **Node.js:** download the LTS installer for macOS from https://nodejs.org/en/download and run it.
2. **Git:** open Terminal (Command + Space, type "Terminal", Enter), type `git --version`, press Enter. If it isn't installed, click Install when the Mac offers.
3. **Get the game:** in Terminal, run:
   ```
   git clone -b claude/fervent-goodall-sbay7v https://github.com/cyates1707/Guess-Star.git
   cd Guess-Star
   npm install
   ```

## Start the game

1. In Terminal, go to the game folder and start it:
   ```
   cd Guess-Star
   npm run dev
   ```
2. Open **http://localhost:5173** in Chrome.
3. Keep Terminal open while playing. Closing it stops the game.

## Get the latest version

1. In the Terminal window running the game, press **Control + C**.
2. Run:
   ```
   git pull
   npm install
   npm run dev
   ```
3. Reload the page in Chrome.

## Play

1. **Pick a mode:** Solo, or Play with a Friend (2 players take turns on one screen).
2. **Pick a category:** Movies, TV Shows, Songs, or Mixed.
3. **Press Start.** In Play with a Friend, each player enters a name first.
4. **Each round:** look at the clue and name the title before the timer runs out.
   - **Say it:** the mic is on automatically. Only the right title counts, so talking is fine. "My answer is Frozen" works.
   - **Or type it** and press Enter. Small typos are accepted.
   - **Pass** skips the clue.
5. **10 rounds per player,** then the final scoreboard.

## Scoring

- **Correct:** 100 points, plus up to 100 more for answering fast.
- **Wrong typed guess:** minus 10. Wrong spoken guesses cost nothing.
- **Pass or time runs out:** 0.

## Controls

- **TV remote or keyboard:** arrow keys move, Enter / OK selects, Back or Escape opens "Quit this game?"
- **Phone or computer:** tap or click.
- **⌂ Home** (top left during a game): asks before quitting. The timer pauses while it asks.
- **🎤 Mic on / off:** your choice is remembered.

## Settings

- **Timer:** 10 to 60 seconds (default 15).
- **Microphone, sound effects, announcer voice:** each can be switched on or off.
- **Player names.**

## Notes

- Voice guessing needs Chrome, Edge or Safari, and an internet connection. Chrome asks for mic permission the first time.
- Short titles like "Up" can be picked up from normal conversation.
- Clue images: put a file in `public/clues/<category>/` named as listed in `src/data/<category>.json` (for example `public/clues/movies/jaws.jpg`). It replaces the emoji automatically.

## Prompt Challenge (draw-and-guess with AI)

1. Pick **Prompt Challenge**, choose a category, press **Start Game**.
2. Choose **Same phone**, **Host an online game** or **Join with a code**.
   - **Online:** the host reads out the 4-letter room code. The friend picks Prompt Challenge, then Join with a code, and types it.
3. The describer sees a secret title and has 30 seconds to type a description. Saying the title is blocked.
4. An AI artist draws the description (can take up to a minute). The other player guesses from the picture as usual.
5. Roles swap each round. The guesser scores as normal; the describer gets 50 for a correct guess.

Descriptions are sent to a free image service to make the picture. Do not type anything private.
