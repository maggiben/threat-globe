import * as THREE from 'three';

class GroupEx extends THREE.Group {
  constructor(name) {
    super();
    this.name = name;
    this.type = 'GroupEx';
  }

  getObjectsByProperty(property, value) {
    return this.children.filter(child => (child[property] === value));
  }

  getObjectByType(type) {
    return this.children.find(child => (child.type === type));
  }
}

export default GroupEx;
