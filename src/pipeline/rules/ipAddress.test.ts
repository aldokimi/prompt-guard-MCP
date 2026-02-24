import { describe, it, expect } from "vitest";
import { IpAddressDetector } from "./ipAddress.js";

describe("IpAddressDetector", () => {
  const detector = new IpAddressDetector();

  it("detects IPv4 addresses", () => {
    const result = detector.detect("Server at 192.168.1.100 is down");
    expect(result.spans).toHaveLength(1);
    expect(result.spans[0].text).toBe("192.168.1.100");
    expect(result.spans[0].entityType).toBe("IP_ADDRESS");
  });

  it("assigns higher confidence to private IPs", () => {
    const result = detector.detect("10.0.0.1 and 8.8.8.8");
    expect(result.spans).toHaveLength(2);
    const privateIp = result.spans.find((s) => s.text === "10.0.0.1");
    const publicIp = result.spans.find((s) => s.text === "8.8.8.8");
    expect(privateIp!.confidence).toBeGreaterThan(publicIp!.confidence);
  });

  it("detects multiple IPs", () => {
    const result = detector.detect("Hosts: 172.16.0.1, 172.16.0.2, 172.16.0.3");
    expect(result.spans).toHaveLength(3);
  });

  it("rejects invalid octets", () => {
    const result = detector.detect("Not an IP: 999.999.999.999");
    expect(result.spans).toHaveLength(0);
  });
});
