/**
 * FILE: packages/shared/skill-catalog.ts
 * PURPOSE: Lists the 16 skills students rate themselves on, each with a free learning resource used in the roadmap.
 * USED BY: scoring.ts (skill gaps), API schemas, AssessmentPage, SkillRoadmapPage, CareerDetailPage.
 *
 * HOW TO CHANGE (quick edits):
 *  - To add or rename a skill -> edit a row in `skillCatalog`: [id, display name, resource name, resource URL].
 *  - After adding a skill, update the "Rate all 16 listed skills" message in apps/api/src/schemas/career.schemas.ts and give careers a level for it in starter-careers.data.ts.
 *  - To change a learning link shown in the roadmap -> edit the last two items of that skill row.
 */
// CHANGE HERE: add/rename skills and their learning links in this table.
export const skillCatalog = [
  [
    'programming',
    'Programming',
    'MDN JavaScript Guide',
    'https://developer.mozilla.org/en-US/docs/Web/JavaScript/Guide',
  ],
  ['data', 'Data analysis', 'Kaggle Learn', 'https://www.kaggle.com/learn'],
  [
    'design',
    'Design and prototyping',
    'Figma Learn',
    'https://help.figma.com/hc/en-us/categories/360002051613',
  ],
  [
    'communication',
    'Communication',
    'OpenLearn communication courses',
    'https://www.open.edu/openlearn/',
  ],
  [
    'research',
    'Research and critical thinking',
    'OpenLearn research courses',
    'https://www.open.edu/openlearn/',
  ],
  ['math', 'Mathematics', 'Khan Academy mathematics', 'https://www.khanacademy.org/math'],
  ['leadership', 'Leadership', 'OpenLearn leadership courses', 'https://www.open.edu/openlearn/'],
  [
    'writing',
    'Writing and documentation',
    'Google technical writing',
    'https://developers.google.com/tech-writing',
  ],
  ['business', 'Business fundamentals', 'HP LIFE business courses', 'https://www.life-global.org/'],
  ['systems', 'Systems and networking', 'Cisco Skills for All', 'https://skillsforall.com/'],
  [
    'security',
    'Security fundamentals',
    'PortSwigger Web Security Academy',
    'https://portswigger.net/web-security',
  ],
  [
    'project',
    'Project organisation',
    'Atlassian project management',
    'https://www.atlassian.com/work-management/project-management',
  ],
  [
    'empathy',
    'Listening and empathy',
    'OpenLearn psychology courses',
    'https://www.open.edu/openlearn/',
  ],
  [
    'finance',
    'Financial literacy',
    'Khan Academy financial literacy',
    'https://www.khanacademy.org/college-careers-more/financial-literacy',
  ],
  [
    'science',
    'Scientific reasoning',
    'Khan Academy science',
    'https://www.khanacademy.org/science',
  ],
  [
    'practical',
    'Practical problem solving',
    'Arduino tutorials',
    'https://docs.arduino.cc/tutorials/',
  ],
].map(([id, name, resource, url]) => ({ id, name, resource, url }));
export const skillName = (id: string) => skillCatalog.find((s) => s.id === id)?.name ?? id;
