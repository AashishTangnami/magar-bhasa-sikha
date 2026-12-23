# Akkha Magar: redesign workflow

This is the proposed workflow for the redesign. It describes the plan, not what the app does today.

**The idea:** you enter a Magar home as a guest and become family. You learn phrases from real, named speakers, and the people in the courtyard speak more Magar to you as you remember more.

## 1. The whole picture

Speakers provide the language, learners use it at home, and what happens there shapes what gets recorded next.

```mermaid
flowchart LR
    A["Magar speakers<br/>Dhut, Kham, Kaike"] --> B["Record phrases<br/>and stories"]
    B --> C["Second speaker<br/>reviews"]
    C --> D["Courtyard scenes<br/>in the app"]
    D --> E["Learner practises"]
    E --> F["Learner speaks Magar<br/>with family"]
    F --> G["Families ask for<br/>new phrases"]
    G --> A
```

## 2. The learner's journey

```mermaid
flowchart TD
    A["Open the app"] --> B{"Which Magar does<br/>your family speak?"}
    B -->|"Dhut, Kham or Kaike"| D["Enter that courtyard"]
    B -->|"I don't know"| C["Suggest one from<br/>home district"]
    C --> D
    D --> E["Someone calls you over"]
    E --> F["Hear the phrase"]
    F --> G["Work out the meaning<br/>from the scene"]
    G --> H["Say it and compare<br/>with the speaker"]
    H --> I["Use it with<br/>someone at home"]
    I --> J{"Remember it<br/>days later?"}
    J -->|"Not yet"| F
    J -->|"Yes"| K["Grandmother uses<br/>more Magar with you"]
    K --> E
```

There are no coins, XP or streaks. Progress is how much Magar the family speaks to you.

## 3. How a phrase gets into the app

Nothing is published without the speaker's consent and a second speaker's review.

```mermaid
flowchart TD
    A["Choose a phrase<br/>for a scene"] --> B{"Speaker agrees<br/>to publish?"}
    B -->|"No"| X["Do not publish"]
    B -->|"Yes"| C["Record the speaker"]
    C --> D["Write it in Devanagari<br/>and Roman, with meanings"]
    D --> E["Generate Akkha<br/>from the Devanagari"]
    E --> F{"Second speaker<br/>reviews"}
    F -->|"Needs correcting"| C
    F -->|"Families say it<br/>differently"| G["Keep both versions<br/>and label each one"]
    F -->|"Approved"| H["Publish with speaker<br/>and reviewer credited"]
    G --> H
```

## 4. From MVP to funding

```mermaid
flowchart TD
    A["Confirm speakers and<br/>reviewers, agree pay"] --> B["Record one scene:<br/>Maghe Sankranti, 10 phrases"]
    B --> C["Build the hear, say,<br/>recall loop"]
    C --> D["Test with 5 learners"]
    D --> E{"At least 3 return<br/>the next week?"}
    E -->|"No"| F["Fix the loop"]
    F --> D
    E -->|"Yes"| G["Add 10 recorded phrases<br/>for each other language"]
    G --> H["Pilot with about<br/>20 learners"]
    H --> I["Prepare demo, results,<br/>letters of support and budget"]
    I --> J["Apply for grants and<br/>community funding"]
    J --> K["Fund more speakers<br/>and scenes"]
```

The full scene is planned in Dhut. If a Kham speaker is available first, start with Kham instead.

## Still to decide

- Which speakers and reviewers are available for each language?
- Which Magar organisation will support the project?
- How much will speakers and reviewers be paid?
