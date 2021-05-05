var height = 400;
var width = 956;
var fov = 63;

var tLow = 0.00000000001;

var canvas = null;
var ctx = null;

var shapes = [];
var sun;
var lights = [];

var sunRays = [10, 5];
var envRays = [10, 0];

var sky;
var fog;

var prevRow = -1;

function main(){
    canvas = document.getElementById("canvas");
    canvas.height = height;
    canvas.width = width;
    ctx = canvas.getContext("2d");

    var camera = new Camera(new Vector(-10.5, 2, 0), 0, 0, width, height, fov, 255);

    sky = new Color(0.3, 0.8, 1);
    fog = 0.07;

    var sundir = new Vector(0.5,-1,1);
    sundir.normalize();
    var suncolor = new Color(1.5,1.5,1.5);
    sun = new Sun(sundir, suncolor, 0.015);

    shapes.push(new Plane(new Vector(0, 0, 0), new Material(new Color(0.7, 0, 0.1), 0), new Vector(0, 1, 0)));
    
    var radius = 5;
    var ground = Math.pow(Math.pow(radius, 2) - Math.pow(radius * Math.sin(Math.PI/6), 2), 0.5);
    var spacingZ = radius * Math.cos(Math.PI/6);
    var spacingX = 2 * Math.sin(Math.PI/3) * spacingZ;
    var offsetX = radius - (spacingX / 2);
    for(let x=-2; x<8; x++){
        for(let z=-6; z<6; z++){
            if((x & 1) == (z & 1)){
                shapes.push(new Spire(new Vector(x*spacingX-offsetX, radius, z*spacingZ), new Material(new Color(0.7, 0, 0.1), 0), new Vector(0, 1, 0), radius, 0));
            }else{
                shapes.push(new Spire(new Vector(x*spacingX+offsetX, radius, z*spacingZ), new Material(new Color(0.7, 0, 0.1), 0), new Vector(0, 1, 0), radius, Math.PI));
            }
            
        }
    }

    //shapes.push(new Plane(new Vector(0, 0, 0), new Material(new Color(0.4, 0.5, 0.2), 0), new Vector(0, 1, 0)));
    //shapes.push(new Sphere(new Vector(0, 1, 0), new Material(new Color(0.1, 0, 0.7), 0), 1));
    //shapes.push(new Sphere(new Vector(0, 2.6, 0), new Material(new Color(0.6, 0, 0.7), 0), 0.7));
    //shapes.push(new Sphere(new Vector(0, 3.6, 0), new Material(new Color(0.6, 0, 0), 0), 0.4));

    console.log("start");
    camera.render();
    console.log("end");
}

class Vector{
    constructor(x, y, z){
        this.x = x;
        this.y = y;
        this.z = z;
    }

    dot(vector){
        return this.x*vector.x + this.y*vector.y + this.z*vector.z;
    }

    add(vector){
        return new Vector(this.x + vector.x, this.y + vector.y, this.z + vector.z);
    }

    sub(vector){
        return new Vector(this.x - vector.x, this.y - vector.y, this.z - vector.z);
    }

    length(){
        return Math.sqrt(this.length2());
    }

    length2(){
        return this.x*this.x + this.y*this.y + this.z*this.z;
    }

    normalize(){
        var length = this.length();
        this.x /= length;
        this.y /= length;
        this.z /= length;
    }

    invert(){
        return new Vector(-this.x, -this.y, -this.z);
    }

    reflectOff(normal){
        var mult = -2*this.dot(normal);
        return new Vector(normal.x*mult, normal.y*mult, normal.z*mult);
    }
}

class Ray{
    constructor(pos, dir){
        this.pos = pos;
        this.dir = dir;
    }
}

class Color{
    constructor(r, g, b){
        this.r = r;
        this.g = g;
        this.b = b;
    }
}

class Diffuse {
    constructor(r, g, b){
        this.r = r;
        this.g = g;
        this.b = b;
    }
}

class Material {
    constructor(albedo, smoothness){
        this.albedo = albedo;
        this.smoothness = smoothness;
    }
}

class Pixel {
    constructor(r, g, b){
        this.r = r;
        this.g = g;
        this.b = b;
    }
}

class Camera{
    constructor(pos, yaw, pitch, width, height, fov, exposure){
        this.pos = pos;
        this.yaw = yaw;
        this.pitch = pitch;
        this.width = width;
        this.height = height;
        this.depth = width / (2*Math.tan(fov*Math.PI/360));
        this.exposure = exposure;
    }

    //r=d−2(d⋅n)n    reflection

    render(){
        var cy = Math.cos(this.yaw);
        var cz = Math.cos(this.pitch);
        var sy = Math.sin(this.yaw);
        var sz = Math.sin(this.pitch);
        var forward = new Vector(cz*cy, -sz, cz*sy);
        var up = new Vector(sz*cy, cz, sz*sy);
        var left = new Vector(-sy, 0, cy);
        for(var v=0; v<this.height; v++){
            for(var u=0; u<this.width; u++){
                var x = forward.x*this.depth + up.x*(this.height/2 - v) + left.x*(this.width/2 - u);
                var y = forward.y*this.depth + up.y*(this.height/2 - v) + left.y*(this.width/2 - u);
                var z = forward.z*this.depth + up.z*(this.height/2 - v) + left.z*(this.width/2 - u);
                var dir = new Vector(x,y,z);
                dir.normalize();
                var ray = new Ray(this.pos, dir);
                var t = Number.MAX_VALUE;
                var index = -1;
                for(var i=0; i<shapes.length; i++){
                    var t1 = shapes[i].getIntersect(ray);
                    if(t1 > 0 && t1 < t){
                        t = t1;
                        index = i;
                    }
                }
                var color = sky;

                var colorMult = Math.pow(1 - fog, t);

                if(index >= 0 && colorMult > 0.001){
                    var point = new Vector(ray.pos.x + ray.dir.x*t, ray.pos.y + ray.dir.y*t, ray.pos.z + ray.dir.z*t);
                    
                    var normal = shapes[index].getNormal(point);

                    color = new Color(0,0,0);

                    for(var k=0; k<sunRays[0]; k++){
                        var blocked = false;

                        var rand = new Vector(Math.random()*2-1, Math.random()*2-1, Math.random()*2-1);
                        rand.normalize();
                        var sun_spot = new Vector(sun.dir.x + rand.x*sun.size, sun.dir.y + rand.y*sun.size, sun.dir.z + rand.z*sun.size);
                        sun_spot.normalize();

                        if(sun_spot.dot(normal) >= 0){
                            blocked = true;
                        }else{
                            var ray1 = new Ray(point, sun_spot.invert());
                            
                            for(var i=0; i<shapes.length; i++){
                                var t1 = shapes[i].getIntersect(ray1);
                                if(t1 >= tLow){
                                    blocked = true;
                                    break;
                                }
                            }
                        }
    
                        if(!blocked){
                            var intensity = -normal.dot(sun_spot);

                            color.r += shapes[index].mat.albedo.r*sun.color.r*intensity/sunRays[0];
                            color.g += shapes[index].mat.albedo.g*sun.color.g*intensity/sunRays[0];
                            color.b += shapes[index].mat.albedo.b*sun.color.b*intensity/sunRays[0];
                        }
                    }
                    color.r = (color.r * colorMult) + ((1 - colorMult) * sky.r);
                    color.g = (color.g * colorMult) + ((1 - colorMult) * sky.g);
                    color.b = (color.b * colorMult) + ((1 - colorMult) * sky.b);

                }
                ctx.fillStyle = "rgb("+Math.min(color.r*this.exposure, 255)+","+Math.min(color.g*this.exposure, 255)+","+Math.min(color.b*this.exposure, 255)+")";
                ctx.fillRect(u,v,1,1);

                var percent = (this.width * v + u) / (this.width*this.height) * 100;

                if(percent % 1 == 0){
                    console.log(percent + "%");
                }
                
            }
        }
    }
}

class Sun {
    constructor(dir, color, size){
        this.dir = dir;
        this.color = color;
        this.size = size;
    }
}

class Light {
    constructor(pos, color){
        this.pos = pos;
        this.color = color;
    }
}

class Shape{
    constructor(pos, mat){
        this.pos = pos;
        this.mat = mat;
    }

    getIntersect(ray){}

    getNormal(vector){}
}

class Sphere extends Shape{
    constructor(pos, mat, radius){
        super(pos, mat);
        this.radius = radius;
    }

    getIntersect(ray){
        var pos = new Vector(ray.pos.x - this.pos.x, ray.pos.y - this.pos.y, ray.pos.z - this.pos.z);
        var b = 2 * pos.dot(ray.dir);
        var c = pos.length2() - this.radius*this.radius;
        var tmp = b*b - 4*c;
        if(tmp >= 0){
            return (-b - Math.sqrt(tmp)) / 2;
        }else{
            return 0;
        }
    }

    getNormal(point){
        var dir = new Vector(point.x-this.pos.x, point.y-this.pos.y, point.z-this.pos.z);
        dir.normalize();
        return dir;
    }
}

/*
class Cylinder extends Shape{
    constructor(pos, mat, dir, radius, length){
        super(pos, mat);
        this.dir = dir;
        this.radius = radius;
        this.length = length;
    }

    getIntersect(ray){
        a = ray.pos+ray.dir*t;
        b = this.pos+this.dir*s;
        (ray.pos+ray.dir*t - this.pos+this.dir*s).dot(this.dir) = 0;
        (ray.pos+ray.dir*t - this.pos+this.dir*s).length() = this.radius;
        (2t-3s)(2t-3s) + (4t-5s)^2 + (6t-7s)^2 = 25
        4t^2 -12ts + 9s^2 = 25
        9s^2 -12ts + 4t^2-25 = 0
        a = 9
        b = -12t
        c = 4t^2-25
        s = (12t + sqrt((12t)^2 - 4*9*4t^2-25)) / 2*9
    }

    getNormal(point){
        
    }
}
*/

class Plane extends Shape{
    constructor(pos, mat, dir){
        super(pos, mat);
        this.dir = dir;
    }

    getIntersect(ray){
        var tmp = ray.dir.dot(this.dir);
        if(tmp != 0){
            var t = ((this.pos.sub(ray.pos)).dot(this.dir)) / tmp;
            if(t > 0){
                return t;
            }else{
                return 0;
            }
        }else{
            return 0;
        }
    }

    getForward(point){
        var vec = new Vector(point.x - this.pos.x, point.y - this.pos.y, point.z - this.pos.z);
        return this.dir.dot(vec) >= 0;
    }

    getNormal(point){
        return this.dir;
    }
}

class Box extends Shape{
    constructor(pos, mat, dir, roll, width, length, height){
        super(pos, mat);
        this.dir = dir;
        this.roll = roll;
        this.width = width;
        this.length = length;
        this.height = height;
    }

    getIntersect(ray){
        var tmp = ray.dir.dot(this.dir);
        if(tmp != 0){
            var t = (this.pos.dot(this.dir) - ray.pos.dot(this.dir)) / tmp;
            if(t > 0){
                return t;
            }else{
                return 0;
            }
        }else{
            return 0;
        }
    }

    getNormal(point){
        return this.dir;
    }
}

class Spire extends Shape{
    constructor(pos, mat, dir, radius, roll){
        super(pos, mat);
        this.dir = dir;
        this.radius = radius;
        this.roll = roll;

        var tmpPos = this.pos.add(new Vector(this.radius*Math.cos(this.roll + 0), 0, this.radius*Math.sin(this.roll + 0)));
        var tmpDir = new Vector(this.radius*Math.cos(this.roll - Math.PI*2/3), 0, this.radius*Math.sin(this.roll - Math.PI*2/3));
        this.sideA = new Plane(tmpPos, null, tmpDir);

        tmpPos = this.pos.add(new Vector(this.radius*Math.cos(this.roll + Math.PI*2/3), 0, this.radius*Math.sin(this.roll + Math.PI*2/3)));
        tmpDir = new Vector(this.radius*Math.cos(this.roll + 0), 0, this.radius*Math.sin(this.roll + 0));
        this.sideB = new Plane(tmpPos, null, tmpDir);

        tmpPos = this.pos.add(new Vector(this.radius*Math.cos(this.roll - Math.PI*2/3), 0, this.radius*Math.sin(this.roll - Math.PI*2/3)));
        tmpDir = new Vector(this.radius*Math.cos(this.roll + Math.PI*2/3), 0, this.radius*Math.sin(this.roll + Math.PI*2/3));
        this.sideC = new Plane(tmpPos, null, tmpDir);

        tmpPos = this.pos;
        tmpDir = this.dir.invert();
        this.middle = new Plane(tmpPos, null, tmpDir);
    }

    getIntersect(ray){
        var pos = new Vector(ray.pos.x - this.pos.x, ray.pos.y - this.pos.y, ray.pos.z - this.pos.z);
        var b = 2 * pos.dot(ray.dir);
        var c = pos.length2() - this.radius*this.radius;
        var tmp = b*b - 4*c;
        if(tmp >= 0){
            var t = (-b + Math.sqrt(tmp)) / 2;
            if(t > 0){
                var point = new Vector(ray.pos.x + ray.dir.x*t, ray.pos.y + ray.dir.y*t, ray.pos.z + ray.dir.z*t);
                if(this.middle.getForward(point) && this.sideA.getForward(point) && this.sideB.getForward(point) && this.sideC.getForward(point)){
                    return t;
                }
            }
        }
        return 0;
    }

    getNormal(point){
        var dir = new Vector(this.pos.x-point.x, this.pos.y-point.y, this.pos.z-point.z);
        dir.normalize();
        return dir;
    }
}

window.onload = ()=>{main();}