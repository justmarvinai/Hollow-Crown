# Questions for you

**Quickest way to answer:** reply `defaults` and I'll go with every recommendation. Or list only what you'd change, like `defaults, but Q1 = C, Q8 = Knight / Priest / Berserker`. You can also write under any question here.

The first five matter most. They are expensive to change later.

---

## The big five

### Q1. Which art direction?
See the live comparison (link in chat) or the pictures in [`docs/art/`](docs/art/).

- **A. High Summer**: realistic warm light, saturated flowers. Clearest in big fights.
- **B. Oil & Canvas**: a moving landscape painting. Most mood, heaviest on the computer.
- **C. Illuminated**: ink lines, flat colours, gilded sky, like a medieval manuscript. Most distinctive.

**Default: A**, with B's heavier skies in story moments and boss arenas, and C's style for the map, loading screens and chapter pages.

Your answer:

### Q2. What will you play on?
I have no graphics card here, so your computer is how we find out whether the game is fast enough. Please tell me your **computer or graphics card, screen resolution and browser**.

**Default:** desktop and laptop with mouse and keyboard, current Chrome, Edge, Firefox or Safari, aiming for 60 fps at 1080p on a mid-range laptop. Phones and tablets are not supported.

Your answer:

### Q3. Will this ever make money?
Vercel's free Hobby plan is for **personal, non-commercial use only**. Selling the game, ads or donations would need a paid plan or another host. The game is plain static files, so moving later is easy.

**Default:** non-commercial, stays on Hobby.

Your answer:

### Q4. How do we get test builds to you?
The simplest way: connect this GitHub repository to a Vercel project once. After that, every push gives you a link.

**Default:** you connect the repo to Vercel. I work on my branch and you test its preview link. When you approve a milestone, it goes to `main`, which is the public version.

Your answer:

### Q5. Are the milestones the right size?
There are nine, in [ROADMAP.md](ROADMAP.md), each ending in something playable. The first is pure combat, no story or loot. The first complete region is M4.

**Default:** as written. For feedback, just tell me what felt bad, in any form. Screenshots help.

Your answer:

---

## Story and tone

### Q6. Do you like the story?
Short version without the ending: the king is dead, the crown is in five pieces, and working people are going "hollow". They keep doing their jobs, don't answer, and kill anyone in the way. The five royal officers holding the pieces are the big bosses. The prettiest fields are where it is worst. Full version with spoilers: [docs/STORY.md](docs/STORY.md).

**Default:** yes, go with this.

Your answer:

### Q7. How violent?
- **A.** Splinters, straw, petals and dust. No blood.
- **B.** Some blood in hits, no gore.
- **C.** Full Diablo.

**Default: A for the hollowed** (they burst into straw and gold petals, which suits the story and looks better in sunlight), **B for living humans**.

Your answer:

---

## Classes and combat

### Q8. Class names
**Default:** **Warden** (tank, Defense), **Cantor** (support, Intelligence, fights with rhythm and chords), **Reaver** (damage, Strength).

Your answer:

### Q9. Fixed abilities, or a choice?
You asked for three abilities. I suggest three *equipped* at once on Q/E/R, with three options per key unlocked by level 20. So nine per class.

**Default:** choice, nine per class.

Your answer:

### Q10. Timed button presses in boss battles?
Press at the moment your hit lands for extra damage. Press as the boss strikes to dodge or parry. It keeps the turn-based fights from feeling slow next to the field combat. An automatic setting would exist.

**Default:** yes.

Your answer:

### Q11. Companions
Eight to find, up to three with you, each usable in two roles. In the field they act on their own with simple orders. In boss battles you control everyone.

**Default:** as described. The first joins within 15 minutes.

Your answer:

### Q12. Changing your build
**Default:** respec any time at the tavern for gold. Cheap early, never painful.

Your answer:

### Q13. Do enemies level with you?
**Default:** no. Each region has a level range, so you can come back later and feel strong. Crown Tiers after the story scale everything up.

Your answer:

### Q14. What happens when you die?
**Default:** you wake at the last waystone, keep everything, and enemies are back. Boss battles restart at once. An optional one-life mode comes after the story.

Your answer:

### Q15. How long should it be?
**Default:** about 12 to 15 hours for the story, 25 or more with everything, then repeatable harder tiers and a boss rush.

Your answer:

---

## Everything else

### Q16. Character creation
**Default:** class, name, two body types, a handful of faces, hair, beard, skin and hair colours, and a personal cloth colour that shows on your gear. No detailed face sliders: the camera is too far away for them to matter.

Your answer:

### Q17. Languages
**Default:** English only at first. All text is stored separately, so another language such as German can be added later without touching the game.

Your answer:

### Q18. Where are saves kept?
- **A.** In your browser, with export and import to a file. No account.
- **B.** Also in the cloud with a login, so you can switch computers. Needs a database and more upkeep.

**Default: A.** B can be added later.

Your answer:

### Q19. Sound
I'll generate all music and effects myself, with real melodies for each region. Voices are the one thing I can't do convincingly.

**Default:** music, effects and short grunts and shouts, with written dialogue and no spoken lines.

Your answer:

### Q20. Controller support?
**Default:** mouse and keyboard first, controller in M9 if you want it.

Your answer:

### Q21. Three things I added. Keep them?
1. **Field work:** optional tasks in each region that weaken its boss, such as burning his barn so he starts without armour. It ties the two combat styles together.
2. **Your weapon decides your left and right click**, your class decides Q/E/R. Finding a new weapon type changes how you play.
3. **The ending changes how the whole world looks** afterwards.

**Default:** keep all three.

Your answer:

### Q22. Anything else?
A game whose combat *feel* you love, something you hate in ARPGs, a boss or place you've always wanted. One sentence is plenty.

Your answer:

---

**What happens next:** I put your answers into the docs, show you what changed, and wait for your **GO** before starting M1.
