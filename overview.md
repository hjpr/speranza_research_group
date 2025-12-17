# Speranza Research Group

---

## Concept

Built for ARC Raiders. Creates an analytical economic foundation that converts items from the game into a fundamental currency of "seeds".

This breaks the economy into a scrap value denominated in seeds, a crafting value denominated in seeds, a trading value which gets adjusted based on real time trades that are being performed. Each item also has a cost to buy and a price to sell. Numerous metrics can be derived from these core values.

Ex. Celeste sells Metal Parts and Rubber Parts each for 1 seed so we set the scrap value of Metal Parts and Rubber Parts to 1 seed. We can recycle Mechanical Components down to 3 Metal Parts so the scrap value is 3 seeds, but as it requires 7 Metal Parts and 3 Rubber Parts, the crafting value is 10 seeds because of the value of the underlying component cost.

---

## Utility

The design of this economic system is such to create fair trades and support an unofficial trading platform that players can use to offer items and purchase items like blueprints and weapons. This also allows for a Karma system that helps players avoid bad actors and increase the likelihood of a good handoff.

It also provides guidelines for how to trade safely. 

---

## Stack

Database: SQLite

Web: React + Vite + Reshaped

Authentication: Supabase


