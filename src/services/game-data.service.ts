import { Injectable, signal, computed, effect } from '@angular/core';

// --- Types ---

export type ConditionType = 
  | 'var_gt' | 'var_lt' | 'var_eq'
  | 'has_item' | '!has_item'
  | 'affinity_gt' | 'affinity_lt';

export type EffectType = 
  | 'var_add' | 'var_sub' | 'var_set'
  | 'get_item' | 'lose_item'
  | 'affinity_add' | 'affinity_sub';

export interface Condition {
  type: ConditionType;
  targetId: string;
  value: number;
}

export interface Effect {
  type: EffectType;
  targetId: string;
  value: number;
}

export interface Choice {
  id: string;
  text: string;
  targetNodeId: string;
  conditions: Condition[];
  effects: Effect[];
}

export interface DialogueSegment {
  id: string;
  speakerId?: string; // undefined = narration (pure text)
  text: string;
}

export interface StoryNode {
  id: string;
  title: string;
  // REMOVED: text: string;
  // REMOVED: speakerId?: string;
  dialogue: DialogueSegment[]; // New structure for script
  backgroundImage?: string;
  nextNodeId?: string;
  type: NodeType;
  choices: Choice[];
}

export type NodeType = 'normal' | 'ending';

export interface Npc {
  id: string;
  name: string;
  avatar: string;
  description: string;
  initialAffinity: number;
}

export interface Item {
  id: string;
  name: string;
  description: string;
  type: 'prop' | 'clue';
  icon?: string;
}

export interface GlobalVar {
  id: string;
  name: string;
  initialValue: number;
  visible: boolean;
  isSystem?: boolean;
}

export interface PlayerConfig {
  name: string;
  avatar: string;
}

export interface GameProject {
  title: string;
  version: string;
  startNodeId: string;
  player: PlayerConfig;
  nodes: StoryNode[];
  npcs: Npc[];
  items: Item[];
  variables: GlobalVar[];
}

const DEFAULT_PROJECT: GameProject = {
  title: '新冒险故事',
  version: '1.1.0',
  startNodeId: 'node_1',
  player: {
    name: '主角',
    avatar: 'https://picsum.photos/seed/player/200/200'
  },
  nodes: [
    {
      id: 'node_1',
      title: '序章：醒来',
      type: 'normal',
      backgroundImage: 'https://picsum.photos/seed/forest/800/600',
      dialogue: [
        { id: 'd_1', text: '你睁开眼睛，发现自己躺在一片陌生的森林里。' },
        { id: 'd_2', text: '阳光透过树叶洒在脸上，不远处传来流水的响声。' }
      ],
      choices: [
        {
          id: 'c_1',
          text: '查看周围',
          targetNodeId: 'node_2',
          conditions: [],
          effects: []
        },
        {
          id: 'c_2',
          text: '检查背包',
          targetNodeId: 'node_3',
          conditions: [],
          effects: []
        }
      ]
    },
    {
      id: 'node_2',
      title: '河流',
      type: 'normal',
      dialogue: [
        { id: 'd_3', text: '你走向水声的方向，发现一条清澈的小溪。' },
        { id: 'd_4', speakerId: 'npc_1', text: '喂！那边的那个人！' },
        { id: 'd_5', text: '你转过头，看到一个少女正站在河对岸。' }
      ],
      choices: []
    },
    {
      id: 'node_3',
      title: '空空如也',
      type: 'normal',
      dialogue: [
         { id: 'd_6', text: '背包里什么都没有，除了一个奇怪的笔记本。' }
      ],
      choices: []
    }
  ],
  npcs: [
    { id: 'npc_1', name: '神秘少女', avatar: 'https://picsum.photos/seed/girl/200/200', description: '森林里遇到的奇怪女孩', initialAffinity: 0 }
  ],
  items: [
    { id: 'item_1', name: '破旧笔记', description: '上面写满看不懂的符号', type: 'clue' }
  ],
  variables: [
    { id: 'var_1', name: '体力', initialValue: 100, visible: true },
    { id: 'var_2', name: '金币', initialValue: 0, visible: true },
    { id: 'var_3', name: '隐藏数值', initialValue: 0, visible: false } 
  ]
};

@Injectable({
  providedIn: 'root'
})
export class GameDataService {
  // The entire project state
  project = signal<GameProject>(JSON.parse(JSON.stringify(DEFAULT_PROJECT)));
  
  // UI State
  selectedNodeId = signal<string | null>('node_1');
  
  constructor() {}

  // --- Project Actions ---
  
  updateProjectMetadata(title: string, player: PlayerConfig) {
    this.project.update(p => ({
      ...p,
      title: title,
      player: player
    }));
  }

  // --- Node Actions ---

  addNode() {
    const newId = `node_${Date.now()}`;
    const newNode: StoryNode = {
      id: newId,
      title: '新场景',
      type: 'normal',
      dialogue: [
        { id: `d_${Date.now()}`, text: '请输入内容...' }
      ],
      choices: []
    };
    this.project.update(p => ({
      ...p,
      nodes: [...p.nodes, newNode]
    }));
    this.selectedNodeId.set(newId);
  }

  deleteNode(id: string) {
    if (this.project().nodes.length <= 1) return; 
    
    if (id === this.project().startNodeId) {
      alert("无法删除开始节点。请先将其他节点设为开始节点（在编辑器右上角设置）。");
      return;
    }

    this.project.update(p => ({
      ...p,
      nodes: p.nodes.filter(n => n.id !== id)
    }));
    
    if (this.selectedNodeId() === id) {
      this.selectedNodeId.set(this.project().nodes[0].id);
    }
  }

  updateNode(updatedNode: StoryNode) {
    this.project.update(p => ({
      ...p,
      nodes: p.nodes.map(n => n.id === updatedNode.id ? updatedNode : n)
    }));
  }

  setStartNode(id: string) {
    this.project.update(p => ({ ...p, startNodeId: id }));
  }

  // --- Database Actions ---
  
  addNpc() {
    this.project.update(p => ({
      ...p,
      npcs: [...p.npcs, { id: `npc_${Date.now()}`, name: '新角色', description: '', avatar: '', initialAffinity: 0 }]
    }));
  }

  deleteNpc(id: string) {
    this.project.update(p => ({ ...p, npcs: p.npcs.filter(n => n.id !== id) }));
  }

  updateNpc(npc: Npc) {
    this.project.update(p => ({ ...p, npcs: p.npcs.map(n => n.id === npc.id ? npc : n) }));
  }

  addItem() {
    this.project.update(p => ({
      ...p,
      items: [...p.items, { id: `item_${Date.now()}`, name: '新物品', description: '', type: 'prop' }]
    }));
  }

  deleteItem(id: string) {
    this.project.update(p => ({ ...p, items: p.items.filter(i => i.id !== id) }));
  }

  updateItem(item: Item) {
    this.project.update(p => ({ ...p, items: p.items.map(i => i.id === item.id ? item : i) }));
  }

  addVariable() {
    this.project.update(p => ({
      ...p,
      variables: [...p.variables, { id: `var_${Date.now()}`, name: '新变量', initialValue: 0, visible: true }]
    }));
  }

  deleteVariable(id: string) {
    this.project.update(p => ({ ...p, variables: p.variables.filter(v => v.id !== id) }));
  }
  
  updateVariable(variable: GlobalVar) {
    this.project.update(p => ({ ...p, variables: p.variables.map(v => v.id === variable.id ? variable : v) }));
  }

  // --- IO ---

  exportProject() {
    const dataStr = JSON.stringify(this.project(), null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const regex = new RegExp('[^a-zA-Z0-9\\u4e00-\\u9fa5]', 'g');
    const safeTitle = this.project().title.replace(regex, '_');
    const exportFileDefaultName = `project_${safeTitle}_${new Date().toISOString().slice(0,10)}.avg.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }

  exportPublishFile() {
    const dataStr = JSON.stringify(this.project(), null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const regex = new RegExp('[^a-zA-Z0-9\\u4e00-\\u9fa5]', 'g');
    const safeTitle = this.project().title.replace(regex, '_');
    const exportFileDefaultName = `GAME_${safeTitle}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  }

  importProject(file: File): Promise<boolean> {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const obj = JSON.parse(event.target?.result as string);
            if (obj.nodes && obj.startNodeId) {
                // Compatibility Migrations
                if (!obj.player) {
                    obj.player = { name: '主角', avatar: 'https://picsum.photos/seed/player/200/200' };
                }
                if (obj.variables) {
                    obj.variables.forEach((v: any) => {
                        if (v.visible === undefined) v.visible = true;
                    });
                }
                
                // MIGRATION: Convert old 'text' + 'speakerId' to 'dialogue' array
                obj.nodes.forEach((n: any) => {
                    if (!n.dialogue) {
                        n.dialogue = [{
                            id: `migrated_${Date.now()}_${Math.random()}`,
                            text: n.text || '',
                            speakerId: n.speakerId // Keep original speaker if any
                        }];
                        // Clean up old fields if you want, or leave them ignored
                        delete n.text;
                        delete n.speakerId;
                    }
                });
                
                this.project.set(obj);
                this.selectedNodeId.set(obj.startNodeId || obj.nodes[0]?.id);
                resolve(true);
            } else {
                alert('文件格式无效：缺少必要的节点数据');
                resolve(false);
            }
          } catch (e) {
            console.error(e);
            alert('文件格式错误：无法解析 JSON');
            resolve(false);
          }
        };
        reader.readAsText(file);
    });
  }
}