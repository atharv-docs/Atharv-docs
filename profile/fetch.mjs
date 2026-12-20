import { mkdir, writeFile } from 'node:fs/promises';
import config from './config.json' with {type:'json'};

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.log('No GITHUB_TOKEN. Keeping any saved data, otherwise rendering a labeled sample.');
  process.exit(0);
}

async function query(fields, cursor = null) {
  const response = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {Authorization: 'Bearer ' + token, 'Content-Type':'application/json'},
    body: JSON.stringify({
      query: 'query($name:String!, $cursor:String){user(login:$name){' + fields + '}}',
      variables: {name:config.username, cursor}
    }),
    signal: AbortSignal.timeout(30000)
  });
  if (!response.ok) throw Error('GitHub HTTP ' + response.status);
  const {data,errors} = await response.json();
  if (errors || !data?.user) throw Error(JSON.stringify(errors ?? 'GitHub user missing'));
  return data.user;
}

// One year of contribution activity. Repository totals are public and owner-only.
const activity = `
  followers { totalCount }
  contributionsCollection {
    totalCommitContributions totalPullRequestContributions totalIssueContributions
    contributionCalendar { totalContributions weeks {
      contributionDays { date contributionCount contributionLevel }
    } }
  }`;
const repositories = `
  repositories(first:50, after:$cursor, privacy:PUBLIC, ownerAffiliations:[OWNER]) {
    pageInfo {hasNextPage endCursor}
    totalCount
    nodes {
      isFork stargazerCount
      languages(first:100, orderBy:{field:SIZE,direction:DESC}) {
        edges {size node {name}}
      }
    }
  }`;
const first = await query(activity + repositories);
let page = first.repositories;
let stars = 0;
const languages = {};
while (true) {
  for (const repo of page.nodes) {
    stars += repo.stargazerCount;
    if (repo.isFork) continue;
    for (const {node,size} of repo.languages.edges)
      languages[node.name] = (languages[node.name] ?? 0) + size;
  }
  if (!page.pageInfo.hasNextPage) break;
  page = (await query(repositories,page.pageInfo.endCursor)).repositories;
}
const c = first.contributionsCollection;
const calendar = c.contributionCalendar;
const days = calendar.weeks.flatMap(w => w.contributionDays).map(d => ({
  date:d.date, count:d.contributionCount,
  level:['NONE','FIRST_QUARTILE','SECOND_QUARTILE','THIRD_QUARTILE','FOURTH_QUARTILE'].indexOf(d.contributionLevel)
}));
if(!days.length) throw Error('Missing calendar');
const result = {
  username:config.username, commits:c.totalCommitContributions,
  prs:c.totalPullRequestContributions, issues:c.totalIssueContributions,
  stars, repos:first.repositories.totalCount, followers:first.followers.totalCount,
  languages, days, total:calendar.totalContributions
};
await mkdir('profile/data',{recursive:true});
await writeFile('profile/data/github.json', JSON.stringify(result,null,2));
console.log('Received %d days and %d public repositories.', days.length, result.repos);
