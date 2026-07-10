import { BrowserProvider, Contract, ContractFactory, isAddress } from "ethers";
import { CONTRACT_ABI, CONTRACT_BYTECODE } from "./generated/contract.js";
import { formatTimestamp, safeHttpUrl, shortAddress } from "./format.js";
import "./style.css";

const BASE_CHAIN_ID = 8453n;
const BASE_CHAIN_HEX = "0x2105";
const BASESCAN = "https://basescan.org";
const STORAGE_KEY = "base-buildlog:contract:v1";

const state = {
  provider: null,
  signer: null,
  account: null,
  onBase: false,
  contract: null,
  contractAddress: null,
  busy: false,
};

const dom = {
  connectButton: document.querySelector("#connectButton"),
  switchNetworkButton: document.querySelector("#switchNetworkButton"),
  deployButton: document.querySelector("#deployButton"),
  loadContractButton: document.querySelector("#loadContractButton"),
  contractAddress: document.querySelector("#contractAddress"),
  walletStat: document.querySelector("#walletStat"),
  deployerStat: document.querySelector("#deployerStat"),
  projectCountStat: document.querySelector("#projectCountStat"),
  versionStat: document.querySelector("#versionStat"),
  transactionBar: document.querySelector("#transactionBar"),
  transactionMessage: document.querySelector("#transactionMessage"),
  transactionLink: document.querySelector("#transactionLink"),
  refreshButton: document.querySelector("#refreshButton"),
  projectList: document.querySelector("#projectList"),
  projectTab: document.querySelector("#projectTab"),
  milestoneTab: document.querySelector("#milestoneTab"),
  projectForm: document.querySelector("#projectForm"),
  milestoneForm: document.querySelector("#milestoneForm"),
  projectName: document.querySelector("#projectName"),
  repositoryUrl: document.querySelector("#repositoryUrl"),
  metadataUri: document.querySelector("#metadataUri"),
  milestoneProjectId: document.querySelector("#milestoneProjectId"),
  milestoneTitle: document.querySelector("#milestoneTitle"),
  proofUri: document.querySelector("#proofUri"),
  toast: document.querySelector("#toast"),
};

let toastTimer;

function setTransaction(message, tone = "neutral", url = null) {
  dom.transactionMessage.textContent = message;
  dom.transactionBar.dataset.tone = tone;
  dom.transactionLink.classList.toggle("hidden", !url);
  if (url) dom.transactionLink.href = url;
}

function notify(message) {
  clearTimeout(toastTimer);
  dom.toast.textContent = message;
  dom.toast.classList.add("visible");
  toastTimer = setTimeout(() => dom.toast.classList.remove("visible"), 2600);
}

function friendlyError(error) {
  if (error?.code === 4001 || error?.code === "ACTION_REJECTED") return "Wallet request rejected.";
  if (error?.shortMessage) return error.shortMessage;
  if (error?.reason) return error.reason;
  return error?.message?.split("\n")[0] || "Unexpected wallet error.";
}

function setBusy(busy) {
  state.busy = busy;
  updateControls();
}

function updateControls() {
  const readyToDeploy = Boolean(state.account && state.onBase && !state.busy);
  const readyToWrite = Boolean(state.contract && state.account && state.onBase && !state.busy);
  dom.deployButton.disabled = !readyToDeploy;
  dom.refreshButton.disabled = !state.contract || state.busy;
  dom.projectForm.querySelector("button[type=submit]").disabled = !readyToWrite;
  dom.milestoneForm.querySelector("button[type=submit]").disabled = !readyToWrite;
  dom.connectButton.disabled = state.busy;
  dom.loadContractButton.disabled = state.busy;
  dom.switchNetworkButton.classList.toggle("hidden", !state.account || state.onBase);
}

async function connectWallet() {
  if (!window.ethereum) {
    setTransaction("No browser wallet detected. Install or unlock Rabby, then reload.", "error");
    return;
  }

  setBusy(true);
  setTransaction("Waiting for wallet connection…", "pending");
  try {
    state.provider = new BrowserProvider(window.ethereum);
    await state.provider.send("eth_requestAccounts", []);
    state.signer = await state.provider.getSigner();
    state.account = await state.signer.getAddress();
    const network = await state.provider.getNetwork();
    state.onBase = network.chainId === BASE_CHAIN_ID;

    dom.walletStat.textContent = shortAddress(state.account);
    dom.walletStat.title = state.account;
    dom.connectButton.textContent = shortAddress(state.account);

    if (!state.onBase) {
      setTransaction("Wallet connected. Switch to Base Mainnet before deploying.", "warning");
    } else {
      setTransaction("Wallet connected to Base. Deploy or load a BuildLog contract.", "success");
    }

    const savedAddress = new URLSearchParams(location.search).get("contract") || localStorage.getItem(STORAGE_KEY);
    if (savedAddress && isAddress(savedAddress) && state.onBase) {
      dom.contractAddress.value = savedAddress;
      await loadContract(savedAddress, false);
    }
  } catch (error) {
    setTransaction(friendlyError(error), "error");
  } finally {
    setBusy(false);
  }
}

async function switchToBase() {
  if (!window.ethereum) return;
  setBusy(true);
  setTransaction("Confirm the Base network switch in your wallet…", "pending");
  try {
    await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: BASE_CHAIN_HEX }] });
  } catch (error) {
    if (error.code !== 4902) {
      setTransaction(friendlyError(error), "error");
      setBusy(false);
      return;
    }

    await window.ethereum.request({
      method: "wallet_addEthereumChain",
      params: [{
        chainId: BASE_CHAIN_HEX,
        chainName: "Base Mainnet",
        nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
        rpcUrls: ["https://mainnet.base.org"],
        blockExplorerUrls: [BASESCAN],
      }],
    });
  }

  setBusy(false);
  await connectWallet();
}

async function deployContract() {
  if (!state.signer || !state.onBase) return;
  setBusy(true);
  setTransaction("Review the contract deployment in Rabby. Value must be 0 ETH.", "pending");
  try {
    const factory = new ContractFactory(CONTRACT_ABI, CONTRACT_BYTECODE, state.signer);
    const contract = await factory.deploy();
    const transaction = contract.deploymentTransaction();
    setTransaction("Deployment submitted. Waiting for Base confirmation…", "pending", `${BASESCAN}/tx/${transaction.hash}`);
    await contract.waitForDeployment();
    const address = await contract.getAddress();
    dom.contractAddress.value = address;
    localStorage.setItem(STORAGE_KEY, address);
    await loadContract(address, false);
    setTransaction("BuildLog deployed from your wallet and ready to use.", "success", `${BASESCAN}/address/${address}`);
    notify("BuildLog deployment confirmed.");
  } catch (error) {
    setTransaction(friendlyError(error), "error");
  } finally {
    setBusy(false);
  }
}

async function loadContract(address = dom.contractAddress.value.trim(), announce = true) {
  if (!state.provider || !state.signer) {
    setTransaction("Connect your wallet before loading a contract.", "warning");
    return;
  }
  if (!state.onBase) {
    setTransaction("Switch to Base Mainnet before loading the contract.", "warning");
    return;
  }
  if (!isAddress(address)) {
    setTransaction("Enter a valid EVM contract address.", "error");
    return;
  }

  setBusy(true);
  try {
    const code = await state.provider.getCode(address);
    if (code === "0x") throw new Error("No contract bytecode exists at this Base address.");

    state.contract = new Contract(address, CONTRACT_ABI, state.signer);
    state.contractAddress = address;
    localStorage.setItem(STORAGE_KEY, address);
    const [deployer, version] = await Promise.all([state.contract.deployer(), state.contract.VERSION()]);
    dom.deployerStat.textContent = shortAddress(deployer);
    dom.deployerStat.title = deployer;
    dom.versionStat.textContent = version;
    dom.contractAddress.value = address;
    await refreshProjects();
    if (announce) setTransaction("BuildLog contract loaded.", "success", `${BASESCAN}/address/${address}`);
  } catch (error) {
    state.contract = null;
    state.contractAddress = null;
    dom.deployerStat.textContent = "Not deployed";
    dom.versionStat.textContent = "—";
    setTransaction(friendlyError(error), "error");
  } finally {
    setBusy(false);
  }
}

function createTextElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

function createSafeLink(label, value) {
  const href = safeHttpUrl(value);
  if (!href) return null;
  const link = createTextElement("a", "project-link", label);
  link.href = href;
  link.target = "_blank";
  link.rel = "noreferrer";
  return link;
}

function renderProject(project, milestones) {
  const article = document.createElement("article");
  article.className = "project-card";

  const top = document.createElement("div");
  top.className = "project-card-top";
  top.append(
    createTextElement("span", "project-id", `PROJECT #${project.id}`),
    createTextElement("span", project.active ? "project-status active" : "project-status", project.active ? "Active" : "Archived"),
  );

  const title = createTextElement("h3", null, project.name);
  const meta = createTextElement(
    "p",
    "project-meta",
    `${shortAddress(project.builder)} · ${formatTimestamp(project.updatedAt)}`,
  );

  const links = document.createElement("div");
  links.className = "project-links";
  const repositoryLink = createSafeLink("Repository", project.repositoryUrl);
  const metadataLink = createSafeLink("Live / metadata", project.metadataUri);
  if (repositoryLink) links.append(repositoryLink);
  if (metadataLink) links.append(metadataLink);

  const timeline = document.createElement("div");
  timeline.className = "milestone-list";
  if (!milestones.length) {
    timeline.append(createTextElement("p", "no-milestones", "No milestones recorded yet."));
  } else {
    for (const milestone of milestones.slice().reverse()) {
      const row = document.createElement("div");
      row.className = "milestone-row";
      const detail = document.createElement("div");
      detail.append(
        createTextElement("strong", null, milestone.title),
        createTextElement("span", null, formatTimestamp(milestone.createdAt)),
      );
      row.append(createTextElement("span", "timeline-dot", ""), detail);
      const proofLink = createSafeLink("Proof", milestone.proofUri);
      if (proofLink) row.append(proofLink);
      timeline.append(row);
    }
  }

  article.append(top, title, meta);
  if (links.children.length) article.append(links);
  article.append(timeline);
  return article;
}

async function refreshProjects() {
  if (!state.contract) return;
  dom.projectList.replaceChildren(createTextElement("p", "loading-state", "Reading Base…"));
  try {
    const count = Number(await state.contract.projectCount());
    dom.projectCountStat.textContent = String(count);
    if (!count) {
      const empty = document.createElement("div");
      empty.className = "empty-state";
      empty.append(
        createTextElement("strong", null, "No projects recorded"),
        createTextElement("p", null, "Use Create project to publish the first builder record."),
      );
      dom.projectList.replaceChildren(empty);
      return;
    }

    const firstId = Math.max(1, count - 7);
    const ids = Array.from({ length: count - firstId + 1 }, (_, index) => count - index);
    const records = await Promise.all(ids.map(async (id) => {
      const [project, milestones] = await Promise.all([
        state.contract.getProject(id),
        state.contract.getMilestones(id),
      ]);
      return { project, milestones };
    }));
    dom.projectList.replaceChildren(...records.map(({ project, milestones }) => renderProject(project, milestones)));
    dom.milestoneProjectId.value ||= String(count);
  } catch (error) {
    dom.projectList.replaceChildren(createTextElement("p", "error-state", friendlyError(error)));
  }
}

async function submitProject(event) {
  event.preventDefault();
  if (!state.contract || !dom.projectForm.reportValidity()) return;
  setBusy(true);
  setTransaction("Review the project record transaction in Rabby…", "pending");
  try {
    const transaction = await state.contract.createProject(
      dom.projectName.value.trim(),
      dom.repositoryUrl.value.trim(),
      dom.metadataUri.value.trim(),
    );
    setTransaction("Project transaction submitted. Waiting for Base…", "pending", `${BASESCAN}/tx/${transaction.hash}`);
    await transaction.wait();
    await refreshProjects();
    setTransaction("Project recorded on Base.", "success", `${BASESCAN}/tx/${transaction.hash}`);
    notify("Project record confirmed.");
  } catch (error) {
    setTransaction(friendlyError(error), "error");
  } finally {
    setBusy(false);
  }
}

async function submitMilestone(event) {
  event.preventDefault();
  if (!state.contract || !dom.milestoneForm.reportValidity()) return;
  setBusy(true);
  setTransaction("Review the milestone transaction in Rabby…", "pending");
  try {
    const transaction = await state.contract.addMilestone(
      dom.milestoneProjectId.value,
      dom.milestoneTitle.value.trim(),
      dom.proofUri.value.trim(),
    );
    setTransaction("Milestone submitted. Waiting for Base…", "pending", `${BASESCAN}/tx/${transaction.hash}`);
    await transaction.wait();
    dom.milestoneTitle.value = "";
    dom.proofUri.value = "";
    await refreshProjects();
    setTransaction("Milestone anchored on Base.", "success", `${BASESCAN}/tx/${transaction.hash}`);
    notify("Milestone confirmed.");
  } catch (error) {
    setTransaction(friendlyError(error), "error");
  } finally {
    setBusy(false);
  }
}

function setTab(mode) {
  const projectMode = mode === "project";
  dom.projectTab.setAttribute("aria-selected", String(projectMode));
  dom.milestoneTab.setAttribute("aria-selected", String(!projectMode));
  dom.projectForm.classList.toggle("hidden", !projectMode);
  dom.milestoneForm.classList.toggle("hidden", projectMode);
}

dom.connectButton.addEventListener("click", connectWallet);
dom.switchNetworkButton.addEventListener("click", switchToBase);
dom.deployButton.addEventListener("click", deployContract);
dom.loadContractButton.addEventListener("click", () => loadContract());
dom.refreshButton.addEventListener("click", refreshProjects);
dom.projectForm.addEventListener("submit", submitProject);
dom.milestoneForm.addEventListener("submit", submitMilestone);
dom.projectTab.addEventListener("click", () => setTab("project"));
dom.milestoneTab.addEventListener("click", () => setTab("milestone"));

if (location.hostname.endsWith("github.io")) {
  dom.metadataUri.value = "https://thunkybin.github.io/base-buildlog/";
}

if (window.ethereum?.on) {
  window.ethereum.on("accountsChanged", () => location.reload());
  window.ethereum.on("chainChanged", () => location.reload());
}

updateControls();
