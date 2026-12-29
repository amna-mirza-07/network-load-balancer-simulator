export const CASE_STUDIES = [
  {
    id: 1,
    slug: "normal-load",
    path: "/case-studies/normal-load",
    title: "Scenario 1 – Normal Load Distribution",
    shortTitle: "Normal Load",
    summary: "All 3 servers online. Send 9 numbered requests to verify Round Robin distribution.",
  },
  {
    id: 2,
    slug: "single-failure",
    path: "/case-studies/single-failure",
    title: "Scenario 2 – Single Server Failure",
    shortTitle: "Single Server Failure",
    summary: "Stop 1 backend server, show its actual failure reason, and route traffic to healthy nodes.",
  },
  {
    id: 3,
    slug: "server-overloading",
    path: "/case-studies/server-overloading",
    title: "Scenario 3 – Server Overloading",
    shortTitle: "Server Overloading",
    summary: "Keep 1 server online and send 50, 100, or custom requests to observe queue & latency.",
  },
  {
    id: 4,
    slug: "complete-failure",
    path: "/case-studies/complete-failure",
    title: "Scenario 4 – Complete Server Failure",
    shortTitle: "Complete Failure",
    summary: "Stop all 3 backend servers and inspect HTTP 503 unavailability handling.",
  },
  {
    id: 5,
    slug: "server-recovery",
    path: "/case-studies/server-recovery",
    title: "Scenario 5 – Server Recovery",
    shortTitle: "Server Recovery",
    summary: "Restart failed servers, verify health checks, and restore balanced Round Robin routing.",
  },
];

export function getCaseStudyBySlug(slug) {
  return CASE_STUDIES.find((item) => item.slug === slug) || CASE_STUDIES[0];
}
