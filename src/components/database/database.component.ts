import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { GameDataService, Npc, PlayerConfig } from '../../services/game-data.service';

@Component({
  selector: 'app-database',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="h-full flex flex-col bg-white">
      <!-- Tabs -->
      <div class="flex border-b border-slate-200">
        <button 
          *ngFor="let tab of tabs" 
          (click)="activeTab = tab.id"
          [class.border-b-2]="activeTab === tab.id"
          [class.border-primary]="activeTab === tab.id"
          [class.text-primary]="activeTab === tab.id"
          class="px-6 py-3 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
          {{tab.name}}
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-6 bg-slate-50/50">
        
        <!-- SETTINGS TAB (Project & Player) -->
        @if (activeTab === 'settings') {
           <div class="space-y-8 max-w-2xl mx-auto">
              
              <!-- Project Settings -->
              <div class="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
                 <h3 class="text-lg font-bold text-slate-700 mb-4 pb-2 border-b border-slate-100">项目信息</h3>
                 <div class="space-y-4">
                    <div>
                       <label class="block text-sm font-medium text-slate-600 mb-1">游戏标题 (Project Name)</label>
                       <input 
                         [ngModel]="data.project().title" 
                         (ngModelChange)="updateSettings($event, data.project().player)"
                         class="w-full bg-slate-50 text-black border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary font-bold text-lg">
                       <p class="text-xs text-slate-400 mt-1">保存工程或发布游戏时将使用此名称作为文件名。</p>
                    </div>
                 </div>
              </div>

              <!-- Player Settings -->
              <div class="bg-white p-6 rounded-lg border border-slate-200 shadow-sm">
                 <h3 class="text-lg font-bold text-slate-700 mb-4 pb-2 border-b border-slate-100">主角设定 (Player Info)</h3>
                 
                 <div class="flex items-start gap-6">
                    <!-- Avatar Upload -->
                    <div class="flex flex-col items-center gap-2">
                       <div class="w-24 h-24 rounded-full bg-slate-100 overflow-hidden border-2 border-slate-200 shadow-inner">
                          <img [src]="data.project().player.avatar || 'https://via.placeholder.com/150'" class="w-full h-full object-cover">
                       </div>
                       <button (click)="playerAvatarInput.click()" class="text-xs bg-slate-200 hover:bg-slate-300 px-3 py-1 rounded border border-slate-300 transition-colors">
                          更换头像
                       </button>
                       <input #playerAvatarInput type="file" class="hidden" accept="image/*" (change)="handlePlayerAvatar($event)">
                    </div>

                    <div class="flex-1 space-y-4">
                        <div>
                           <label class="block text-sm font-medium text-slate-600 mb-1">主角姓名</label>
                           <input 
                             [ngModel]="data.project().player.name" 
                             (ngModelChange)="updateSettings(data.project().title, {name: $event, avatar: data.project().player.avatar})"
                             class="w-full bg-slate-50 text-black border border-slate-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-primary">
                        </div>
                        <div>
                           <label class="block text-sm font-medium text-slate-600 mb-1">头像链接 (可选)</label>
                           <input 
                             [ngModel]="data.project().player.avatar" 
                             (ngModelChange)="updateSettings(data.project().title, {name: data.project().player.name, avatar: $event})"
                             placeholder="https://..." 
                             class="w-full bg-slate-50 text-black border border-slate-300 rounded-lg px-3 py-2 text-xs">
                        </div>
                    </div>
                 </div>
              </div>

           </div>
        }

        <!-- NPCs Tab -->
        @if (activeTab === 'npcs') {
          <div class="space-y-6">
            <div class="flex justify-between items-center">
              <h3 class="text-lg font-bold text-slate-700">角色列表</h3>
              <button (click)="data.addNpc()" class="btn-primary">+ 新增角色</button>
            </div>
            
            <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              @for (npc of data.project().npcs; track npc.id) {
                <div class="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex flex-col gap-3">
                  <div class="flex items-start gap-3">
                    <div class="w-12 h-12 rounded bg-slate-100 flex-shrink-0 overflow-hidden">
                       <img [src]="npc.avatar || 'https://via.placeholder.com/100'" class="w-full h-full object-cover">
                    </div>
                    <div class="flex-1 min-w-0">
                      <input [(ngModel)]="npc.name" placeholder="角色名" class="w-full bg-white text-black border border-slate-200 rounded px-2 py-1 font-bold focus:ring-2 focus:ring-primary mb-1">
                      
                      <div class="flex gap-1">
                        <input [(ngModel)]="npc.avatar" placeholder="头像URL" class="w-full bg-white text-black border border-slate-200 rounded px-2 py-1 text-xs focus:ring-2 focus:ring-primary">
                        
                        <!-- Upload Button -->
                        <button (click)="npcFileInput.click()" class="bg-slate-200 hover:bg-slate-300 px-2 rounded text-xs border border-slate-300" title="上传本地图片">📁</button>
                        <input #npcFileInput type="file" class="hidden" accept="image/*" (change)="handleNpcAvatarUpload($event, npc)">
                      </div>
                    </div>
                    <button (click)="data.deleteNpc(npc.id)" class="text-slate-300 hover:text-red-500">
                       <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z" clip-rule="evenodd" /></svg>
                    </button>
                  </div>
                  <textarea [(ngModel)]="npc.description" placeholder="角色描述..." rows="2" class="text-sm rounded bg-white text-black border border-slate-200 resize-none w-full p-2"></textarea>
                  <div class="flex items-center gap-2 text-xs text-slate-500">
                     <span>初始好感:</span>
                     <input type="number" [(ngModel)]="npc.initialAffinity" class="w-16 rounded bg-white text-black border border-slate-200 text-xs py-1 px-2">
                  </div>
                </div>
              }
            </div>
          </div>
        }

        <!-- Items Tab -->
        @if (activeTab === 'items') {
           <div class="space-y-6">
            <div class="flex justify-between items-center">
              <h3 class="text-lg font-bold text-slate-700">道具与线索</h3>
              <button (click)="data.addItem()" class="btn-primary">+ 新增物品</button>
            </div>
             <div class="grid gap-4">
              @for (item of data.project().items; track item.id) {
                 <div class="bg-white p-4 rounded-lg border border-slate-200 shadow-sm flex gap-4 items-start">
                    <div class="flex-1 grid grid-cols-1 md:grid-cols-4 gap-4">
                       <input [(ngModel)]="item.name" placeholder="物品名称" class="font-bold bg-white text-black border border-slate-200 rounded px-2 py-1">
                       <select [(ngModel)]="item.type" class="bg-white text-black border border-slate-200 rounded text-sm px-2 py-1">
                          <option value="prop">普通道具</option>
                          <option value="clue">关键线索</option>
                       </select>
                       <input [(ngModel)]="item.description" placeholder="描述" class="md:col-span-2 bg-white text-black border border-slate-200 rounded text-sm px-2 py-1">
                    </div>
                    <button (click)="data.deleteItem(item.id)" class="text-red-400 p-2 hover:bg-red-50 rounded">删除</button>
                 </div>
              }
             </div>
           </div>
        }

        <!-- Variables Tab -->
        @if (activeTab === 'vars') {
           <div class="space-y-6">
            <div class="flex justify-between items-center">
              <h3 class="text-lg font-bold text-slate-700">全局变量 (Stats)</h3>
              <button (click)="data.addVariable()" class="btn-primary">+ 新增变量</button>
            </div>
            <div class="bg-white rounded-lg border border-slate-200 overflow-hidden">
               <table class="w-full text-sm text-left">
                 <thead class="bg-slate-50 text-slate-500">
                   <tr>
                     <th class="p-3">ID</th>
                     <th class="p-3">名称</th>
                     <th class="p-3">初始值</th>
                     <th class="p-3 w-24">HUD显示</th>
                     <th class="p-3 w-20">操作</th>
                   </tr>
                 </thead>
                 <tbody class="divide-y divide-slate-100">
                   @for (v of data.project().variables; track v.id) {
                     <tr>
                       <td class="p-3 font-mono text-xs text-slate-400">{{v.id}}</td>
                       <td class="p-3"><input [(ngModel)]="v.name" class="bg-white text-black border border-slate-200 rounded w-full py-1 px-2"></td>
                       <td class="p-3"><input type="number" [(ngModel)]="v.initialValue" class="bg-white text-black border border-slate-200 rounded w-24 py-1 px-2"></td>
                       <td class="p-3 text-center">
                          <input type="checkbox" [(ngModel)]="v.visible" class="w-4 h-4 text-blue-600 rounded border-slate-300 focus:ring-blue-500">
                       </td>
                       <td class="p-3">
                         <button (click)="data.deleteVariable(v.id)" class="text-red-500 hover:underline">删除</button>
                       </td>
                     </tr>
                   }
                 </tbody>
               </table>
            </div>
           </div>
        }

      </div>
    </div>
  `,
  styles: [`
    .btn-primary {
      @apply bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors shadow-sm;
    }
  `]
})
export class DatabaseComponent {
  data = inject(GameDataService);
  activeTab: 'settings' | 'npcs' | 'items' | 'vars' = 'settings';
  
  tabs = [
    { id: 'settings', name: '全局设置 (Settings)' },
    { id: 'npcs', name: '角色管理 (NPCs)' },
    { id: 'items', name: '物品库 (Items)' },
    { id: 'vars', name: '数值变量 (Vars)' }
  ];

  updateSettings(newTitle: string, newPlayer: PlayerConfig) {
    this.data.updateProjectMetadata(newTitle, newPlayer);
  }

  handlePlayerAvatar(event: any) {
    const file = event.target.files[0];
    if (file) {
       const reader = new FileReader();
       reader.onload = (e) => {
          const newAvatar = e.target?.result as string;
          this.updateSettings(
             this.data.project().title,
             { ...this.data.project().player, avatar: newAvatar }
          );
       };
       reader.readAsDataURL(file);
    }
  }

  handleNpcAvatarUpload(event: any, npc: Npc) {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const newAvatar = e.target?.result as string;
        // Ensure immutability by creating a new object copy with the new avatar
        const updatedNpc = { ...npc, avatar: newAvatar };
        this.data.updateNpc(updatedNpc);
      };
      reader.readAsDataURL(file);
    }
  }
}