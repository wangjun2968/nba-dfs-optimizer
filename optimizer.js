/**
 * NBA DFS Lineup Optimizer
 * 核心优化算法
 */

// 平台配置
const PLATFORM_CONFIGS = {
  draftkings: {
    name: 'DraftKings',
    salaryCap: 50000,
    positions: ['PG', 'SG', 'SF', 'PF', 'C', 'G', 'F', 'UTIL'],
    positionRules: {
      PG: ['PG'],
      SG: ['SG'],
      SF: ['SF'],
      PF: ['PF'],
      C: ['C'],
      G: ['PG', 'SG'],
      F: ['SF', 'PF'],
      UTIL: ['PG', 'SG', 'SF', 'PF', 'C']
    }
  },
  fanduel: {
    name: 'FanDuel',
    salaryCap: 60000,
    positions: ['PG', 'SG', 'SF', 'PF', 'C', 'G', 'F', 'UTIL'],
    positionRules: {
      PG: ['PG'],
      SG: ['SG'],
      SF: ['SF'],
      PF: ['PF'],
      C: ['C'],
      G: ['PG', 'SG'],
      F: ['SF', 'PF'],
      UTIL: ['PG', 'SG', 'SF', 'PF', 'C']
    }
  }
};

/**
 * 标准化球员数据
 */
function normalizePlayer(player) {
  return {
    id: player.id || `${player.Name}-${Math.random().toString(36).substr(2, 9)}`,
    name: player.Name || player.name,
    position: (player.Position || player.position || '').toUpperCase(),
    salary: parseInt(player.Salary || player.salary || 0),
    projectedPoints: parseFloat(player.ProjectedPoints || player.projectedPoints || player.points || 0),
    team: player.Team || player.team || '',
    opponent: player.Opponent || player.opponent || '',
    ...player
  };
}

/**
 * 检查球员是否符合某个位置要求
 */
function isPositionEligible(player, targetPosition, positionRules) {
  const eligiblePositions = positionRules[targetPosition] || [];
  return eligiblePositions.includes(player.position);
}

/**
 * 计算阵容总薪资
 */
function calculateTotalSalary(lineup) {
  return lineup.reduce((sum, p) => sum + (p ? p.salary : 0), 0);
}

/**
 * 计算阵容总得分
 */
function calculateTotalPoints(lineup) {
  return lineup.reduce((sum, p) => sum + (p ? p.projectedPoints : 0), 0);
}

/**
 * 检查阵容是否有效
 */
function isValidLineup(lineup, positions, salaryCap) {
  const usedPlayerIds = new Set();
  
  for (const player of lineup) {
    if (!player) return false;
    if (usedPlayerIds.has(player.id)) return false;
    usedPlayerIds.add(player.id);
  }
  
  const totalSalary = calculateTotalSalary(lineup);
  return totalSalary <= salaryCap;
}

/**
 * 贪心算法：按得分/薪资比排序
 */
function greedyOptimization(players, config, settings = {}) {
  const { positions, positionRules, salaryCap } = config;
  const { excludedPlayers = [], requiredPlayers = [] } = settings;
  
  // 过滤掉排除的球员
  let filteredPlayers = players.filter(p => !excludedPlayers.includes(p.id));
  
  // 按得分/薪资比排序（效率优先）
  filteredPlayers.sort((a, b) => {
    const ratioA = a.projectedPoints / a.salary;
    const ratioB = b.projectedPoints / b.salary;
    return ratioB - ratioA;
  });
  
  const lineup = [];
  const usedPlayerIds = new Set();
  
  // 先加入必选球员
  for (const requiredId of requiredPlayers) {
    const player = players.find(p => p.id === requiredId);
    if (player) {
      usedPlayerIds.add(player.id);
    }
  }
  
  // 为每个位置选择最佳球员
  for (let i = 0; i < positions.length; i++) {
    const targetPosition = positions[i];
    
    // 查找符合该位置且未被使用的球员
    let bestPlayer = null;
    for (const player of filteredPlayers) {
      if (usedPlayerIds.has(player.id)) continue;
      if (!isPositionEligible(player, targetPosition, positionRules)) continue;
      
      // 临时加入并检查薪资
      const tempLineup = [...lineup, player];
      const tempSalary = calculateTotalSalary(tempLineup);
      
      // 预留剩余位置的最低薪资空间（粗略估计）
      const remainingPositions = positions.length - i - 1;
      const bufferSalary = remainingPositions * 3000; // 每个位置预留 $3k
      
      if (tempSalary + bufferSalary <= salaryCap) {
        bestPlayer = player;
        break;
      }
    }
    
    if (bestPlayer) {
      lineup.push(bestPlayer);
      usedPlayerIds.add(bestPlayer.id);
    } else {
      // 如果找不到，尝试降低标准
      for (const player of filteredPlayers) {
        if (usedPlayerIds.has(player.id)) continue;
        if (!isPositionEligible(player, targetPosition, positionRules)) continue;
        
        lineup.push(player);
        usedPlayerIds.add(player.id);
        break;
      }
    }
  }
  
  return lineup;
}

/**
 * 局部搜索优化：通过交换球员提升阵容
 */
function localSearchOptimization(initialLineup, players, config, settings = {}, iterations = 100) {
  const { positions, positionRules, salaryCap } = config;
  const { excludedPlayers = [], requiredPlayers = [] } = settings;
  
  let bestLineup = [...initialLineup];
  let bestScore = calculateTotalPoints(bestLineup);
  let bestSalary = calculateTotalSalary(bestLineup);
  
  // 过滤可用球员
  const availablePlayers = players.filter(p => 
    !excludedPlayers.includes(p.id) && 
    !bestLineup.find(lp => lp && lp.id === p.id)
  );
  
  // 必选球员不能被替换
  const requiredPlayerIds = new Set(requiredPlayers);
  
  for (let iter = 0; iter < iterations; iter++) {
    let improved = false;
    
    // 尝试每个位置的替换
    for (let i = 0; i < positions.length; i++) {
      const currentPlayer = bestLineup[i];
      const targetPosition = positions[i];
      
      // 跳过必选球员
      if (currentPlayer && requiredPlayerIds.has(currentPlayer.id)) continue;
      
      // 尝试替换为其他球员
      for (const newPlayer of availablePlayers) {
        if (!isPositionEligible(newPlayer, targetPosition, positionRules)) continue;
        if (bestLineup.find(lp => lp && lp.id === newPlayer.id)) continue;
        
        // 创建临时阵容
        const tempLineup = [...bestLineup];
        tempLineup[i] = newPlayer;
        
        // 检查有效性
        if (!isValidLineup(tempLineup, positions, salaryCap)) continue;
        
        // 计算得分
        const tempScore = calculateTotalPoints(tempLineup);
        
        // 如果更好，更新最佳阵容
        if (tempScore > bestScore) {
          bestLineup = tempLineup;
          bestScore = tempScore;
          bestSalary = calculateTotalSalary(tempLineup);
          improved = true;
          break;
        }
      }
      
      if (improved) break;
    }
    
    // 尝试交换两个位置的球员
    for (let i = 0; i < positions.length; i++) {
      for (let j = i + 1; j < positions.length; j++) {
        const player1 = bestLineup[i];
        const player2 = bestLineup[j];
        
        // 跳过必选球员
        if ((player1 && requiredPlayerIds.has(player1.id)) || 
            (player2 && requiredPlayerIds.has(player2.id))) continue;
        
        // 检查位置兼容性
        const canSwap = 
          (!player1 || isPositionEligible(player1, positions[j], positionRules)) &&
          (!player2 || isPositionEligible(player2, positions[i], positionRules));
        
        if (!canSwap) continue;
        
        // 交换
        const tempLineup = [...bestLineup];
        tempLineup[i] = player2;
        tempLineup[j] = player1;
        
        // 检查有效性
        if (!isValidLineup(tempLineup, positions, salaryCap)) continue;
        
        // 计算得分
        const tempScore = calculateTotalPoints(tempLineup);
        
        // 如果更好，更新最佳阵容
        if (tempScore > bestScore) {
          bestLineup = tempLineup;
          bestScore = tempScore;
          bestSalary = calculateTotalSalary(tempLineup);
          improved = true;
          break;
        }
      }
      if (improved) break;
    }
    
    if (!improved) break; // 没有改进，提前退出
  }
  
  return { lineup: bestLineup, totalPoints: bestScore, totalSalary: bestSalary };
}

/**
 * 主优化函数
 */
function optimizeLineup(players, settings = {}) {
  const startTime = Date.now();
  
  // 获取平台配置
  const platform = (settings.platform || 'draftkings').toLowerCase();
  const config = PLATFORM_CONFIGS[platform] || PLATFORM_CONFIGS.draftkings;
  
  // 自定义薪资上限
  const salaryCap = settings.salaryCap || config.salaryCap;
  const activeConfig = { ...config, salaryCap };
  
  // 标准化球员数据
  const normalizedPlayers = players.map(normalizePlayer).filter(p => 
    p.name && p.position && p.salary > 0 && p.projectedPoints > 0
  );
  
  if (normalizedPlayers.length === 0) {
    return {
      success: false,
      error: 'No valid players found. Check your CSV format and required fields.'
    };
  }
  
  // 贪心算法生成初始阵容
  const initialLineup = greedyOptimization(normalizedPlayers, activeConfig, settings);
  
  if (initialLineup.length !== activeConfig.positions.length) {
    return {
      success: false,
      error: 'Could not generate a valid lineup with the given constraints.'
    };
  }
  
  // 局部搜索优化
  const result = localSearchOptimization(initialLineup, normalizedPlayers, activeConfig, settings);
  
  // 格式化结果
  const lineupWithPositions = result.lineup.map((player, index) => ({
    ...player,
    lineupPosition: activeConfig.positions[index]
  }));
  
  const endTime = Date.now();
  
  return {
    success: true,
    lineup: lineupWithPositions,
    totalSalary: result.totalSalary,
    totalPoints: result.totalPoints,
    salaryCap: salaryCap,
    remainingSalary: salaryCap - result.totalSalary,
    platform: platform,
    stats: {
      totalPlayers: normalizedPlayers.length,
      optimizationTime: endTime - startTime,
      iterations: 100
    }
  };
}

module.exports = {
  optimizeLineup,
  PLATFORM_CONFIGS,
  normalizePlayer,
  calculateTotalSalary,
  calculateTotalPoints
};
