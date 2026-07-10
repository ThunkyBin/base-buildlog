// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract BaseBuildLog {
    string public constant VERSION = "1.0.0";
    uint256 public constant MAX_NAME_LENGTH = 80;
    uint256 public constant MAX_URI_LENGTH = 240;

    address public immutable deployer;
    uint256 public projectCount;

    struct Project {
        uint256 id;
        address builder;
        string name;
        string repositoryUrl;
        string metadataUri;
        uint64 createdAt;
        uint64 updatedAt;
        bool active;
    }

    struct Milestone {
        string title;
        string proofUri;
        uint64 createdAt;
    }

    mapping(uint256 => Project) private projects;
    mapping(uint256 => Milestone[]) private projectMilestones;

    error EmptyName();
    error InvalidProject();
    error NotProjectBuilder();
    error ProjectInactive();
    error ValueTooLong();

    event ProjectCreated(
        uint256 indexed projectId,
        address indexed builder,
        string name,
        string repositoryUrl
    );
    event MilestoneAdded(
        uint256 indexed projectId,
        uint256 indexed milestoneIndex,
        address indexed builder,
        string title,
        string proofUri
    );
    event ProjectStatusChanged(uint256 indexed projectId, bool active);

    constructor() {
        deployer = msg.sender;
    }

    modifier onlyProjectBuilder(uint256 projectId) {
        if (projectId == 0 || projectId > projectCount) revert InvalidProject();
        if (projects[projectId].builder != msg.sender) revert NotProjectBuilder();
        _;
    }

    function createProject(
        string calldata name,
        string calldata repositoryUrl,
        string calldata metadataUri
    ) external returns (uint256 projectId) {
        if (bytes(name).length == 0) revert EmptyName();
        if (
            bytes(name).length > MAX_NAME_LENGTH ||
            bytes(repositoryUrl).length > MAX_URI_LENGTH ||
            bytes(metadataUri).length > MAX_URI_LENGTH
        ) revert ValueTooLong();

        projectId = ++projectCount;
        projects[projectId] = Project({
            id: projectId,
            builder: msg.sender,
            name: name,
            repositoryUrl: repositoryUrl,
            metadataUri: metadataUri,
            createdAt: uint64(block.timestamp),
            updatedAt: uint64(block.timestamp),
            active: true
        });

        emit ProjectCreated(projectId, msg.sender, name, repositoryUrl);
    }

    function addMilestone(
        uint256 projectId,
        string calldata title,
        string calldata proofUri
    ) external onlyProjectBuilder(projectId) returns (uint256 milestoneIndex) {
        if (!projects[projectId].active) revert ProjectInactive();
        if (bytes(title).length == 0) revert EmptyName();
        if (bytes(title).length > MAX_NAME_LENGTH || bytes(proofUri).length > MAX_URI_LENGTH) {
            revert ValueTooLong();
        }

        milestoneIndex = projectMilestones[projectId].length;
        projectMilestones[projectId].push(
            Milestone({title: title, proofUri: proofUri, createdAt: uint64(block.timestamp)})
        );
        projects[projectId].updatedAt = uint64(block.timestamp);

        emit MilestoneAdded(projectId, milestoneIndex, msg.sender, title, proofUri);
    }

    function setProjectActive(
        uint256 projectId,
        bool active
    ) external onlyProjectBuilder(projectId) {
        projects[projectId].active = active;
        projects[projectId].updatedAt = uint64(block.timestamp);
        emit ProjectStatusChanged(projectId, active);
    }

    function getProject(uint256 projectId) external view returns (Project memory) {
        if (projectId == 0 || projectId > projectCount) revert InvalidProject();
        return projects[projectId];
    }

    function getMilestones(uint256 projectId) external view returns (Milestone[] memory) {
        if (projectId == 0 || projectId > projectCount) revert InvalidProject();
        return projectMilestones[projectId];
    }

    function getMilestoneCount(uint256 projectId) external view returns (uint256) {
        if (projectId == 0 || projectId > projectCount) revert InvalidProject();
        return projectMilestones[projectId].length;
    }
}
