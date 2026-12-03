export function shuffle(array) {
    const copy = [...array];
    for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
}

export function drawGroups(people, groupsCount, maxMembers, leaderMode) {
    if (!Number.isInteger(groupsCount) || groupsCount < 1) {
        return { error: "Informe um número de grupos válido." };
    }

    if (maxMembers !== null && (!Number.isInteger(maxMembers) || maxMembers < 1)) {
        return { error: "Informe um máximo de membros válido ou deixe o campo vazio." };
    }

    if (people.length < groupsCount) {
        return { error: "Há menos pessoas cadastradas do que grupos." };
    }

    if (maxMembers !== null && people.length > groupsCount * maxMembers) {
        return {
            error: `${people.length} pessoas não cabem em ${groupsCount} grupos com no máximo ${maxMembers} membros cada.`
        };
    }

    let leaders = [];

    if (leaderMode === "manual") {
        leaders = people.filter((person) => person.isLeader);
        if (leaders.length !== groupsCount) {
            return {
                error: `Marque exatamente ${groupsCount} líder(es), um por grupo. Marcados até agora: ${leaders.length}.`
            };
        }
        leaders = shuffle(leaders);
    } else if (leaderMode === "random") {
        leaders = shuffle(people).slice(0, groupsCount);
    }

    const leaderIds = new Set(leaders.map((leader) => leader.id));
    const rest = shuffle(people.filter((person) => !leaderIds.has(person.id)));

    const groups = Array.from({ length: groupsCount }, (_, index) => {
        const leader = leaders[index] ?? null;
        return { leader, members: leader ? [leader] : [] };
    });

    rest.forEach((person, index) => {
        groups[index % groupsCount].members.push(person);
    });

    return { groups };
}