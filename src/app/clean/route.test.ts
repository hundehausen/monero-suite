import { describe, expect, it, vi, afterEach, beforeEach } from "vitest";
import { GET } from "./route";

vi.mock("@vercel/blob", () => ({
  list: vi.fn(),
  del: vi.fn(),
}));

import { del, list } from "@vercel/blob";

const CRON_SECRET = "test-secret";

const authedRequest = () =>
  new Request("https://monerosuite.org/clean", {
    headers: { authorization: `Bearer ${CRON_SECRET}` },
  });

const blob = (pathname: string, hoursAgo: number) => ({
  pathname,
  url: `https://store.public.blob.vercel-storage.com/${pathname}`,
  downloadUrl: `https://store.public.blob.vercel-storage.com/${pathname}?download=1`,
  size: 1,
  uploadedAt: new Date(Date.now() - hoursAgo * 60 * 60 * 1000),
  etag: "etag",
});

const mockedList = vi.mocked(list);
const mockedDel = vi.mocked(del);

beforeEach(() => {
  vi.stubEnv("CRON_SECRET", CRON_SECRET);
  mockedDel.mockResolvedValue(undefined);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("GET /clean", () => {
  it("rejects requests without the cron secret", async () => {
    const res = await GET(new Request("https://monerosuite.org/clean"));
    expect(res.status).toBe(401);
    expect(mockedList).not.toHaveBeenCalled();
  });

  it("deletes expired blobs from every page, not just the first", async () => {
    const firstPageOld = blob("old-1/install.sh", 30);
    const firstPageNew = blob("new-1/install.sh", 1);
    const secondPageOld = blob("old-2/install.sh", 48);

    mockedList
      .mockResolvedValueOnce({
        blobs: [firstPageOld, firstPageNew],
        hasMore: true,
        cursor: "page-2",
      })
      .mockResolvedValueOnce({
        blobs: [secondPageOld],
        hasMore: false,
      });

    const res = await GET(authedRequest());

    expect(res.status).toBe(200);
    expect(mockedList).toHaveBeenCalledTimes(2);
    expect(mockedList).toHaveBeenNthCalledWith(2, { cursor: "page-2" });
    expect(mockedDel.mock.calls.map(([url]) => url)).toEqual([
      firstPageOld.url,
      secondPageOld.url,
    ]);
    await expect(res.json()).resolves.toMatchObject({
      totalBlobs: 3,
      blobsToDelete: 2,
      successfulDeletes: 2,
      failedDeletes: 0,
    });
  });

  it("stops paginating when a page reports more results without a new cursor", async () => {
    mockedList.mockResolvedValue({
      blobs: [blob("new-1/install.sh", 1)],
      hasMore: true,
      cursor: "same-cursor",
    });

    const res = await GET(authedRequest());

    expect(res.status).toBe(200);
    expect(mockedList).toHaveBeenCalledTimes(2);
    expect(mockedDel).not.toHaveBeenCalled();
  });

  it("stops paginating when hasMore is set without a cursor", async () => {
    mockedList.mockResolvedValue({
      blobs: [blob("new-1/install.sh", 1)],
      hasMore: true,
    });

    const res = await GET(authedRequest());

    expect(res.status).toBe(200);
    expect(mockedList).toHaveBeenCalledTimes(1);
  });
});
