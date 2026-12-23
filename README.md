# Aurora

A personal planner that lights up as you finish things. Every habit you complete adds a light to a moving night sky, and every goal grows like a skill tree in a game.

It runs in the browser with no account and no server. Your data never leaves your browser.

![Today screen](docs/today.png)

## What it does

| Screen | Features |
| --- | --- |
| **Today** | Plan by morning, afternoon and evening, your own habits with streaks, water in ml, sleep, gym sets, focus timer, mood |
| **Overview** | Your year in numbers, life balance, habits, energy, money and what comes next on one screen |
| **Week** | Drag and drop calendar and a month view, with your own event types, repeating events, longer or cancelled shifts, sick days |
| **Money** | Expenses and a monthly budget, bills, and pay worked out from your shifts, all in one place |
| **Goals** | A goal tree with sub goals and steps, linked to a grades tracker |
| **Vision board** | Your photos and words, linked to goals. They can also be the background |
| **Roads** | Big goals as a road with stops, built by you or started from a template |
| **Year** | Every day of the year in one picture, with a replay |

The picture on Today follows the real time, season and weather:

![Four seasons](docs/seasons.png)

Some details I care about:

* New here? A short setup helps you choose your own goals and habits, then a tour shows you around.
* Google Calendar works both ways, straight from the browser: see your Google events, and choose which Aurora events to send.
* Type `lecture every mon 9am to 11am` and it lands in the calendar for 12 weeks.
* If a shift runs long, the app updates your pay and offers to move whatever it now overlaps.
* Press `/` on any screen to add something or find it again.
* Pour your water, breathe for a minute with the flower, and drag the moon to log your sleep.
* See what is left this month after your bills, and add the things you buy often with one tap. They print on a receipt.
* Grow a tree. Each day with a finished habit is a leaf, each full sky is a blossom. Drag forward to see where you are going.
* Check your Australian PR points with the test in use today and the new one from 1 July 2027, side by side.
* Get a weekly review written from what you really logged, and a focus for next week that is measured.
* Count the days since something you want to stop. A slip keeps your best count.
* Earn 16 medals. Each one is a star, on Overview and in the night sky on Today.
* Play your month as a short story, and save it as a picture. Money is never on the picture.
* Type `$12 lunch` and it becomes an expense in the right category.
* A goal like *Gym 3 times a week* can fill by itself from your habits.
* The picture on Today follows the clock, the four seasons and your weather. Press *Play the day* to watch a year go by.
* Six colour themes, or *By the clock*, which changes them from morning to night.
* A finished to do turns into sparks. Prefer it calm? Turn all motion off in Settings.
* Hide any card you do not use, and the others fill the gap.
* Deleted something by mistake? There is an Undo.
* On a phone, the week shows one day at a time and the goal tree grows downwards.
* Sick days pause your streaks instead of breaking them.
* When a unit reaches a passing final mark, it completes itself in the goal tree.

| Week | Goals |
| --- | --- |
| ![Week](docs/week.png) | ![Goals](docs/goals.png) |

| Overview | Money |
| --- | --- |
| ![Overview](docs/overview.png) | ![Money](docs/money.png) |

| Roads | The same app in the Mint theme |
| --- | --- |
| ![Roads](docs/roads.png) | ![Mint](docs/mint.png) |

| Look after yourself | Your tree |
| --- | --- |
| ![Water, breathing and sleep](docs/care.png) | ![Your tree](docs/year.png) |

| Medals | Your month as a story |
| --- | --- |
| ![Medals](docs/medals.png) | ![Month story](docs/story.png) |

## Run it

Download the project and open `index.html` in Chrome or Edge. There is nothing to install.

To make one file that you can copy anywhere:

```bash
python build.py
```

## How it is built

Plain HTML, CSS and JavaScript, with no framework and no dependencies at runtime.

* **SVG** draws the goal tree, which makes room for itself as it grows.
* **Canvas** draws a living landscape: sun and moon, clouds, falling leaves, snow, and one lantern on the lake for each habit.
* **Web Animations** move the cards, numbers and the opening, with no animation library.
* **localStorage** keeps the data, with backup and restore as a JSON file. Photos live in IndexedDB.
* **[Open-Meteo](https://open-meteo.com/)** provides the weather.

```
index.html        page structure
css/style.css     look and layout
js/               one file for each part of the app, loaded in order
build.py          joins everything into one HTML file
tests/            browser tests
```

## Tests

```bash
pip install -r requirements-dev.txt
playwright install chromium
pytest
```

## Privacy

Everything you type is saved only in your own browser. The app contacts Open-Meteo for the weather, and only after you enter a city. Read the full [privacy policy](https://sandalu.github.io/Aurora-Dashboard/privacy.html).

## Next steps

* Accounts and sync between devices, with a FastAPI and PostgreSQL backend
* Docker and cloud deployment
* Insights, such as how sleep relates to finished habits

## Credits

I planned the features and directed the design. The planner apps Yearline and Softhour gave me the first ideas for the look. The font is [Figtree](https://github.com/erikdkennedy/figtree), under the SIL Open Font License.
