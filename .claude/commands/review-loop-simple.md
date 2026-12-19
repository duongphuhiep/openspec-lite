Loop this review process 10 times or until the number of remarks < 3.
For each round, start a fresh review without any context from previous rounds (because you have to review also changes that you made in previous rounds). The review process is as follows:

1. Inspire (but do NOT use) the "/dakubo-review-commit-range" skill to review the diff between commitStart=origin/main, commitEnd=local
  - You must also use git-delta similar to "/dakubo-review-commit-range" to have accurate lines number.
2. for each remark:
  1. confirm that the remark is accurate and not over stated or under-stated.
  2. confirm that the remark category matches the remark, not over stated or under-stated.
  3. assign a "priority" to the remark: "MUST FIX", "Should-fix", "Nice-to-fix", "Nitpick"
  4. Plan the fix to address the remark.
    a. Make recommendation.
    b. if the fix require to make choices AND there is no clear winner between multiple choices then stop and ask me.
      - record user decision to the review report.
    c. Fix the remarks and also
      - update the review report
6. commit the fix