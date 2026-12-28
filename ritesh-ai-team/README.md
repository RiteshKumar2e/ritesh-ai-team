# Ritesh AI team

Claude Code ke liye chhe agents, ek workflow command aur ek safety guard.

## Install

Claude Code aur Node.js 18+ chahiye.

    node install.mjs /path/to/repo --dry-run
    node install.mjs /path/to/repo

Phir repo mein `claude` chalao, folder trust karo, aur `/agents` mein team dekho. Pehle se khula session restart karo.

## Use

Poori team, ek command:

    /team Task list mein due-date filter add karo. Refresh ke baad bhi yaad rahe.

Flow: Naksha plan banata hai, tum approve karte ho, Mistri build karta hai, Jaanchu nayi context mein test karta hai, fail ho toh do round tak fix, phir Kaptaan log karta hai. Commit, push aur deploy tumhare haath mein.

Ek agent se kaam:

| Agent | Example |
|---|---|
| Naksha | `@agent-naksha Is repo ka auth flow audit karo` |
| Khoji | `@agent-khoji results/ ke logs se paper ki Table 2 verify karo` |
| Mistri | `@agent-mistri Login par galat password ka error theek karo` |
| Jaanchu | `@agent-jaanchu Current diff ka release check karo` |
| Saathi | `@agent-saathi Is JD se mera resume match karo: ...` |
| Kaptaan | `@agent-kaptaan 10 ghante hain, demo kal hai. Plan banao` |

## Meeting

    /meeting Password reset is hafte banayein ya nahi?

Chhe agents project padh kar apni baat rakhte hain, ek round behas hoti hai, aur faisla tum lete ho. Phir meeting browser mein chalti hai: jo bole wo highlight hota hai, caption aur awaaz ke saath. Meeting mein koi code nahi badalta. Files `ai-team/meetings/` mein rehti hain. Chhe agents chalte hain, isliye ek agent se zyada usage lagta hai.

## Pehle ye bharo

1. `ai-team/PROJECTS.md`: jo project chal raha hai use `ACTIVE` karo.
2. Latest resume `ai-team/private/` mein rakho aur `PROFILE.md` se milao.

`ai-team/` git se bahar hai, isliye push nahi hoga.

## Guard kya karta hai

- Rokta hai: `.env` padhna, code mein secrets, local SQLite, aur agents ka apni limit se bahar likhna
- Poochhta hai: push, deploy, publish, recursive ya force delete, database drop

Guard pattern dekh kar rokta hai. Ye safety net hai, sandbox nahi: script ke andar chhupa command nikal sakta hai. Approval prompt aur `git diff` khud dekho. Ye rules is repo ke poore Claude Code session par lagte hain, sirf agents par nahi.

Local SQLite chahiye toh `ai-team/config.json` mein `"blockLocalDatabase": false` karo.

## Test

    node --test tests/guard.test.mjs

## Hatana

`.claude/agents/`, `.claude/skills/team*`, `.claude/skills/meeting`, `.claude/hooks/team-guard.mjs` aur `ai-team/` se team ki files hatao, aur `.claude/settings.json` se `team-guard.mjs` wala hook.
