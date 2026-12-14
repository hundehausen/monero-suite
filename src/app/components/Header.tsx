import { Menu } from "@mantine/core";
import Image from "next/image";
import { FaGithub } from "react-icons/fa";
import { LuArrowUpRight, LuBookOpen, LuChevronDown } from "react-icons/lu";
import DarkModeToggle from "./DarkModeToggle";
import styles from "./Header.module.css";

export function MoneroMark({ size = 34 }: { size?: number }) {
  return (
    <svg viewBox="0 0 40 40" width={size} height={size} aria-hidden>
      <circle cx="20" cy="20" r="20" fill="#fff" />
      <path d="M.23 23A20 20 0 1 1 39.77 23H34V9L20 23 6 9v14Z" fill="#ff721b" />
      <path d="M1.67 28A20 20 0 0 0 38.33 28H29V21L20 30 11 21v7Z" fill="#545564" />
    </svg>
  );
}

const repo = "https://github.com/hundehausen/monero-suite";

export default function Header() {
  return (
    <header className={styles.header}>
      <div className={`wrap ${styles.bar}`}>
        <div className={styles.brand}>
          <Image src="/monero-suite-logo-small.png" alt="" width={44} height={44} loading="eager" />
          Monero Suite
        </div>
        <nav className={styles.links} aria-label="Resources">
          <Menu shadow="lg" width={230} position="bottom-end">
            <Menu.Target>
              <button className={styles.link} aria-label="Guides">
                <LuBookOpen size={18} /><span>Guides</span><LuChevronDown size={14} />
              </button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item component="a" href={`${repo}#quick-start`} target="_blank">Monero Suite quick start</Menu.Item>
              <Menu.Item component="a" href="https://docs.getmonero.org/interacting/monerod-reference/" target="_blank">Monero node reference</Menu.Item>
              <Menu.Item component="a" href="https://sethforprivacy.com/guides/run-a-p2pool-node/" target="_blank">Seth&apos;s P2Pool guide</Menu.Item>
              <Menu.Item component="a" href="https://docs.docker.com/get-started/docker_cheatsheet.pdf" target="_blank">Docker cheat sheet</Menu.Item>
              <Menu.Divider />
              <Menu.Item component="a" href="https://x.com/hundehausen/" target="_blank">Contact hundehausen</Menu.Item>
            </Menu.Dropdown>
          </Menu>
          <a className={styles.link} href={repo} target="_blank" rel="noopener noreferrer" aria-label="Source code on GitHub">
            <FaGithub size={19} /><span>GitHub</span><LuArrowUpRight size={15} />
          </a>
          <div className={styles.theme}><DarkModeToggle /></div>
        </nav>
      </div>
    </header>
  );
}
